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
 select coalesce(sum(a.worked_seconds),0)::numeric/3600 into v_hours from public.attendance_records a where a.employee_id=v_employee.id and a.attendance_date between v_start and v_end and a.clock_out_at is not null;
 v_eligible_days:=greatest(0,v_end-greatest(v_start,v_employee.joining_date)+1);v_gross:=round(v_employee.compensation_amount*v_eligible_days/v_days,2);
 return query select v_start,v_end,v_employee.compensation_frequency,v_employee.compensation_amount,v_employee.compensation_currency,round(v_hours,2),v_gross,'Fixed-pay estimate prorated by eligible calendar days in the current pay period. Attendance hours are shown separately and do not reduce fixed salary. Approved leave, overtime, deductions, tax and statutory adjustments are not included.';
end; $$;
