create or replace function private.get_my_salary_estimate()
returns table(period_start date,period_end date,salary_basis text,salary_amount numeric,salary_currency text,worked_hours numeric,calculated_gross numeric,calculation_note text)
language plpgsql security definer set search_path=public,private as $$
declare v_employee public.employees;v_today date:=(clock_timestamp() at time zone 'UTC')::date;v_start date;v_end date;v_hours numeric:=0;v_gross numeric:=0;v_days integer;v_eligible_days integer;
begin
 select e.* into v_employee from public.user_profiles p join public.employees e on e.id=p.employee_id where p.id=auth.uid() and p.role_code='employee' and p.is_active=true and p.must_change_password=false and e.status='active';
 if v_employee.id is null then raise exception 'Active employee access is required.';end if;
 if v_employee.compensation_frequency='hourly' then
  v_start:=date_trunc('month',v_today::timestamp)::date;v_end:=v_today;
  select coalesce(sum(a.worked_seconds),0)::numeric/3600 into v_hours from public.attendance_records a where a.employee_id=v_employee.id and a.attendance_date between v_start and v_end and a.clock_out_at is not null;
  v_gross:=round(v_hours*v_employee.compensation_amount,2);
  return query select v_start,v_end,v_employee.compensation_frequency,v_employee.compensation_amount,v_employee.compensation_currency,round(v_hours,2),v_gross,'Hourly estimate: completed attendance hours this month multiplied by the configured hourly rate. Open sessions are excluded.';return;
 elsif v_employee.compensation_frequency='weekly' then v_start:=date_trunc('week',v_today::timestamp)::date;v_end:=v_today;v_days:=7;
 elsif v_employee.compensation_frequency='monthly' then v_start:=date_trunc('month',v_today::timestamp)::date;v_end:=v_today;v_days:=extract(day from(date_trunc('month',v_today::timestamp)+interval '1 month - 1 day'))::integer;
 else raise exception 'Unsupported salary frequency.';end if;
 v_eligible_days:=greatest(0,v_end-greatest(v_start,v_employee.joining_date)+1);v_gross:=round(v_employee.compensation_amount*v_eligible_days/v_days,2);
 return query select v_start,v_end,v_employee.compensation_frequency,v_employee.compensation_amount,v_employee.compensation_currency,0::numeric,v_gross,'Fixed-pay estimate prorated by eligible calendar days in the current pay period. Approved leave, overtime, deductions, tax and statutory adjustments are not included.';
end; $$;
create or replace function public.get_my_salary_estimate()
returns table(period_start date,period_end date,salary_basis text,salary_amount numeric,salary_currency text,worked_hours numeric,calculated_gross numeric,calculation_note text)
language sql security invoker set search_path=public,private as $$ select * from private.get_my_salary_estimate(); $$;

create or replace function private.get_employee_salary_estimate(p_employee_id uuid)
returns table(period_start date,period_end date,salary_basis text,salary_amount numeric,salary_currency text,worked_hours numeric,calculated_gross numeric,calculation_note text)
language plpgsql security definer set search_path=public,private as $$
declare v_actor public.user_profiles;v_employee public.employees;v_today date:=(clock_timestamp() at time zone 'UTC')::date;v_start date;v_end date;v_hours numeric:=0;v_gross numeric:=0;v_days integer;v_eligible_days integer;
begin
 select * into v_actor from public.user_profiles p where p.id=auth.uid() and p.is_active=true and p.role_code in ('super_admin','company_admin','hr_manager');
 if v_actor.id is null then raise exception 'HR authorisation is required.';end if;
 select e.* into v_employee from public.employees e where e.id=p_employee_id and e.status='active' and (v_actor.role_code='super_admin' or (v_actor.company_id=e.company_id and (v_actor.branch_id is null or v_actor.branch_id=e.branch_id)));
 if v_employee.id is null then raise exception 'Employee not found or outside your authorised scope.';end if;
 if v_employee.compensation_frequency='hourly' then
  v_start:=date_trunc('month',v_today::timestamp)::date;v_end:=v_today;
  select coalesce(sum(a.worked_seconds),0)::numeric/3600 into v_hours from public.attendance_records a where a.employee_id=v_employee.id and a.attendance_date between v_start and v_end and a.clock_out_at is not null;
  v_gross:=round(v_hours*v_employee.compensation_amount,2);
  return query select v_start,v_end,v_employee.compensation_frequency,v_employee.compensation_amount,v_employee.compensation_currency,round(v_hours,2),v_gross,'Hourly estimate: completed attendance hours this month multiplied by the configured hourly rate. Open sessions are excluded.';return;
 elsif v_employee.compensation_frequency='weekly' then v_start:=date_trunc('week',v_today::timestamp)::date;v_end:=v_today;v_days:=7;
 elsif v_employee.compensation_frequency='monthly' then v_start:=date_trunc('month',v_today::timestamp)::date;v_end:=v_today;v_days:=extract(day from(date_trunc('month',v_today::timestamp)+interval '1 month - 1 day'))::integer;
 else raise exception 'Unsupported salary frequency.';end if;
 v_eligible_days:=greatest(0,v_end-greatest(v_start,v_employee.joining_date)+1);v_gross:=round(v_employee.compensation_amount*v_eligible_days/v_days,2);
 return query select v_start,v_end,v_employee.compensation_frequency,v_employee.compensation_amount,v_employee.compensation_currency,0::numeric,v_gross,'Fixed-pay estimate prorated by eligible calendar days in the current pay period. Approved leave, overtime, deductions, tax and statutory adjustments are not included.';
end; $$;
create or replace function public.get_employee_salary_estimate(p_employee_id uuid)
returns table(period_start date,period_end date,salary_basis text,salary_amount numeric,salary_currency text,worked_hours numeric,calculated_gross numeric,calculation_note text)
language sql security invoker set search_path=public,private as $$ select * from private.get_employee_salary_estimate(p_employee_id); $$;

create or replace function private.get_my_team_salary_estimates()
returns table(employee_id uuid,employee_code text,employee_name text,designation text,salary_basis text,salary_amount numeric,salary_currency text,period_start date,period_end date,worked_hours numeric,calculated_gross numeric,calculation_note text)
language plpgsql security definer set search_path=public,private as $$
declare v_actor public.user_profiles;v_today date:=(clock_timestamp() at time zone 'UTC')::date;
begin
 select * into v_actor from public.user_profiles p where p.id=auth.uid() and p.is_active=true and p.role_code in ('super_admin','company_admin','hr_manager');
 if v_actor.id is null then raise exception 'HR authorisation is required.';end if;
 return query with eligible as (
  select e.*,case when e.compensation_frequency='weekly' then date_trunc('week',v_today::timestamp)::date else date_trunc('month',v_today::timestamp)::date end as p_start,v_today as p_end,
   case when e.compensation_frequency='weekly' then 7 when e.compensation_frequency='monthly' then extract(day from(date_trunc('month',v_today::timestamp)+interval '1 month - 1 day'))::integer else 1 end as p_days
  from public.employees e where e.status='active' and (v_actor.role_code='super_admin' or (v_actor.company_id=e.company_id and (v_actor.branch_id is null or v_actor.branch_id=e.branch_id)))
 ),calculated as (
  select x.*,coalesce((select sum(a.worked_seconds)::numeric/3600 from public.attendance_records a where a.employee_id=x.id and a.attendance_date between x.p_start and x.p_end and a.clock_out_at is not null),0) as hours_done,
   greatest(0,x.p_end-greatest(x.p_start,x.joining_date)+1) as eligible_days from eligible x
 )
 select c.id,c.employee_code,c.full_name,c.job_title,c.compensation_frequency,c.compensation_amount,c.compensation_currency,c.p_start,c.p_end,round(c.hours_done,2),
  case when c.compensation_frequency='hourly' then round(c.hours_done*c.compensation_amount,2) else round(c.compensation_amount*c.eligible_days/c.p_days,2) end,
  case when c.compensation_frequency='hourly' then 'Completed attendance hours this month multiplied by the configured hourly rate. Open sessions are excluded.' else 'Fixed-pay estimate prorated by eligible calendar days in the current pay period. Approved leave, overtime, deductions, tax and statutory adjustments are not included.' end
 from calculated c order by c.full_name;
end; $$;
create or replace function public.get_my_team_salary_estimates()
returns table(employee_id uuid,employee_code text,employee_name text,designation text,salary_basis text,salary_amount numeric,salary_currency text,period_start date,period_end date,worked_hours numeric,calculated_gross numeric,calculation_note text)
language sql security invoker set search_path=public,private as $$ select * from private.get_my_team_salary_estimates(); $$;

revoke all on function private.get_my_salary_estimate() from public,anon;
revoke all on function private.get_employee_salary_estimate(uuid) from public,anon;
revoke all on function private.get_my_team_salary_estimates() from public,anon;
grant execute on function private.get_my_salary_estimate() to authenticated;
grant execute on function private.get_employee_salary_estimate(uuid) to authenticated;
grant execute on function private.get_my_team_salary_estimates() to authenticated;
revoke all on function public.get_my_salary_estimate() from public,anon;
revoke all on function public.get_employee_salary_estimate(uuid) from public,anon;
revoke all on function public.get_my_team_salary_estimates() from public,anon;
grant execute on function public.get_my_salary_estimate() to authenticated;
grant execute on function public.get_employee_salary_estimate(uuid) to authenticated;
grant execute on function public.get_my_team_salary_estimates() to authenticated;
