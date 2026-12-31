create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete restrict,
  attendance_date date not null,
  clock_in_at timestamptz not null,
  clock_out_at timestamptz,
  worked_seconds bigint generated always as (case when clock_out_at is null then null else floor(extract(epoch from (clock_out_at-clock_in_at)))::bigint end) stored,
  source text not null default 'employee_portal' check (source in ('employee_portal','admin_correction')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_clock_order check (clock_out_at is null or clock_out_at > clock_in_at),
  constraint attendance_one_record_per_day unique (employee_id,attendance_date)
);
create index if not exists attendance_records_employee_date_idx on public.attendance_records(employee_id,attendance_date desc);
create index if not exists attendance_records_date_idx on public.attendance_records(attendance_date desc);

create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete restrict,
  leave_type_code text not null references public.leave_types(code) on update cascade on delete restrict,
  start_date date not null,
  end_date date not null,
  reason text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  reviewer_id uuid references public.user_profiles(id) on delete set null,
  reviewed_at timestamptz,
  reviewer_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint leave_request_date_order check (end_date >= start_date),
  constraint leave_request_reason_length check (char_length(trim(reason)) between 10 and 2000),
  constraint leave_request_review_state check ((status in ('pending','cancelled') and reviewer_id is null and reviewed_at is null) or (status in ('approved','rejected') and reviewer_id is not null and reviewed_at is not null))
);
create index if not exists leave_requests_employee_dates_idx on public.leave_requests(employee_id,start_date desc,end_date desc);
create index if not exists leave_requests_review_idx on public.leave_requests(status,created_at desc);

alter table public.attendance_records enable row level security;
alter table public.leave_requests enable row level security;

create policy attendance_employee_or_hr_read on public.attendance_records for select to authenticated using (
 exists (select 1 from public.user_profiles actor where actor.id=(select auth.uid()) and actor.is_active=true and (
  (actor.role_code='employee' and actor.must_change_password=false and actor.employee_id=attendance_records.employee_id)
  or exists (select 1 from public.employees e where e.id=attendance_records.employee_id and (actor.role_code='super_admin' or (actor.role_code in ('company_admin','hr_manager') and actor.company_id=e.company_id and (actor.branch_id is null or actor.branch_id=e.branch_id))))
 ))
);
create policy leave_requests_employee_or_hr_read on public.leave_requests for select to authenticated using (
 exists (select 1 from public.user_profiles actor where actor.id=(select auth.uid()) and actor.is_active=true and (
  (actor.role_code='employee' and actor.must_change_password=false and actor.employee_id=leave_requests.employee_id)
  or exists (select 1 from public.employees e where e.id=leave_requests.employee_id and (actor.role_code='super_admin' or (actor.role_code in ('company_admin','hr_manager') and actor.company_id=e.company_id and (actor.branch_id is null or actor.branch_id=e.branch_id))))
 ))
);
create policy leave_requests_employee_create on public.leave_requests for insert to authenticated with check (
 status='pending' and reviewer_id is null and reviewed_at is null
 and exists (select 1 from public.user_profiles actor join public.employees e on e.id=actor.employee_id where actor.id=(select auth.uid()) and actor.role_code='employee' and actor.is_active=true and actor.must_change_password=false and e.id=leave_requests.employee_id and e.status='active' and leave_requests.start_date>=e.joining_date)
);
create policy leave_requests_hr_review on public.leave_requests for update to authenticated using (
 status='pending' and exists (select 1 from public.user_profiles actor join public.employees e on e.id=leave_requests.employee_id where actor.id=(select auth.uid()) and actor.is_active=true and (actor.role_code='super_admin' or (actor.role_code in ('company_admin','hr_manager') and actor.company_id=e.company_id and (actor.branch_id is null or actor.branch_id=e.branch_id))))
) with check (status in ('approved','rejected') and reviewer_id=(select auth.uid()) and reviewed_at is not null);

create or replace function private.validate_leave_review() returns trigger language plpgsql set search_path=public,private as $$
begin
 if old.status<>'pending' then raise exception 'Only pending leave requests can be reviewed.'; end if;
 if new.employee_id<>old.employee_id or new.leave_type_code<>old.leave_type_code or new.start_date<>old.start_date or new.end_date<>old.end_date or new.reason<>old.reason then raise exception 'Leave request details cannot be changed during review.'; end if;
 if new.status not in ('approved','rejected') then raise exception 'A leave request must be approved or rejected.'; end if;
 if new.reviewer_id is distinct from auth.uid() or new.reviewed_at is null then raise exception 'A valid reviewer and review timestamp are required.'; end if;
 return new;
end; $$;
create trigger leave_requests_validate_review before update on public.leave_requests for each row execute function private.validate_leave_review();

create or replace function private.mark_my_attendance_start() returns public.attendance_records language plpgsql security definer set search_path=public,private as $$
declare v_employee_id uuid; v_now timestamptz:=clock_timestamp(); v_record public.attendance_records;
begin
 select e.id into v_employee_id from public.user_profiles p join public.employees e on e.id=p.employee_id where p.id=auth.uid() and p.role_code='employee' and p.is_active=true and p.must_change_password=false and e.status='active';
 if v_employee_id is null then raise exception 'Active employee access is required.'; end if;
 insert into public.attendance_records(employee_id,attendance_date,clock_in_at) values(v_employee_id,(v_now at time zone 'UTC')::date,v_now) on conflict(employee_id,attendance_date) do nothing returning * into v_record;
 if v_record.id is null then raise exception 'Attendance has already been started for this UTC date.'; end if;
 return v_record;
end; $$;
create or replace function private.mark_my_attendance_end() returns public.attendance_records language plpgsql security definer set search_path=public,private as $$
declare v_employee_id uuid; v_record public.attendance_records; v_now timestamptz:=clock_timestamp();
begin
 select e.id into v_employee_id from public.user_profiles p join public.employees e on e.id=p.employee_id where p.id=auth.uid() and p.role_code='employee' and p.is_active=true and p.must_change_password=false and e.status='active';
 if v_employee_id is null then raise exception 'Active employee access is required.'; end if;
 update public.attendance_records set clock_out_at=v_now,updated_at=v_now where id=(select a.id from public.attendance_records a where a.employee_id=v_employee_id and a.clock_out_at is null order by a.clock_in_at desc limit 1 for update) returning * into v_record;
 if v_record.id is null then raise exception 'There is no open attendance session to end.'; end if;
 return v_record;
end; $$;
create or replace function public.mark_my_attendance_start() returns public.attendance_records language sql security invoker set search_path=public,private as $$ select private.mark_my_attendance_start(); $$;
create or replace function public.mark_my_attendance_end() returns public.attendance_records language sql security invoker set search_path=public,private as $$ select private.mark_my_attendance_end(); $$;

create or replace function public.get_my_salary_estimate() returns table(period_start date,period_end date,salary_basis text,salary_amount numeric,salary_currency text,worked_hours numeric,calculated_gross numeric,calculation_note text)
language plpgsql security definer set search_path=public,private as $$
declare v_employee public.employees; v_today date:=(clock_timestamp() at time zone 'UTC')::date; v_start date; v_end date; v_hours numeric:=0; v_gross numeric:=0; v_days integer; v_eligible_days integer;
begin
 select e.* into v_employee from public.user_profiles p join public.employees e on e.id=p.employee_id where p.id=auth.uid() and p.role_code='employee' and p.is_active=true and p.must_change_password=false and e.status='active';
 if v_employee.id is null then raise exception 'Active employee access is required.'; end if;
 if v_employee.compensation_frequency='hourly' then
  v_start:=date_trunc('month',v_today::timestamp)::date; v_end:=v_today;
  select coalesce(sum(a.worked_seconds),0)::numeric/3600 into v_hours from public.attendance_records a where a.employee_id=v_employee.id and a.attendance_date between v_start and v_end and a.clock_out_at is not null;
  v_gross:=round(v_hours*v_employee.compensation_amount,2);
  return query select v_start,v_end,v_employee.compensation_frequency,v_employee.compensation_amount,v_employee.compensation_currency,round(v_hours,2),v_gross,'Hourly estimate: completed attendance hours this month multiplied by the configured hourly rate. Open sessions are excluded.'; return;
 elsif v_employee.compensation_frequency='weekly' then v_start:=date_trunc('week',v_today::timestamp)::date; v_end:=v_today; v_days:=7;
 elsif v_employee.compensation_frequency='monthly' then v_start:=date_trunc('month',v_today::timestamp)::date; v_end:=v_today; v_days:=extract(day from(date_trunc('month',v_today::timestamp)+interval '1 month - 1 day'))::integer;
 else raise exception 'Unsupported salary frequency.'; end if;
 v_eligible_days:=greatest(0,v_end-greatest(v_start,v_employee.joining_date)+1); v_gross:=round(v_employee.compensation_amount*v_eligible_days/v_days,2);
 return query select v_start,v_end,v_employee.compensation_frequency,v_employee.compensation_amount,v_employee.compensation_currency,0::numeric,v_gross,'Fixed-pay estimate prorated by eligible calendar days in the current pay period. Approved leave, overtime, deductions, tax and statutory adjustments are not included.';
end; $$;

create or replace function private.set_updated_at() returns trigger language plpgsql set search_path=public,private as $$ begin new.updated_at:=now(); return new; end; $$;
create trigger attendance_records_set_updated_at before update on public.attendance_records for each row execute function private.set_updated_at();
create trigger leave_requests_set_updated_at before update on public.leave_requests for each row execute function private.set_updated_at();
create policy employee_read_active_leave_types on public.leave_types for select to authenticated using(is_active=true and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role_code='employee' and p.is_active=true and p.must_change_password=false));
revoke all on function private.mark_my_attendance_start() from public,anon;
revoke all on function private.mark_my_attendance_end() from public,anon;
grant execute on function private.mark_my_attendance_start() to authenticated;
grant execute on function private.mark_my_attendance_end() to authenticated;
revoke all on function public.mark_my_attendance_start() from public,anon;
revoke all on function public.mark_my_attendance_end() from public,anon;
grant execute on function public.mark_my_attendance_start() to authenticated;
grant execute on function public.mark_my_attendance_end() to authenticated;
revoke all on function public.get_my_salary_estimate() from public,anon;
grant execute on function public.get_my_salary_estimate() to authenticated;
grant select on public.attendance_records to authenticated;
grant select,insert,update on public.leave_requests to authenticated;
