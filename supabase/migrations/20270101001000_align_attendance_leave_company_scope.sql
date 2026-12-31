drop policy if exists attendance_employee_or_hr_read on public.attendance_records;
create policy attendance_employee_or_hr_read on public.attendance_records
for select to authenticated using (
 exists (
  select 1 from public.user_profiles actor
  where actor.id=(select auth.uid()) and actor.is_active=true and (
   (actor.role_code='employee' and actor.must_change_password=false and actor.employee_id=attendance_records.employee_id)
   or exists (
    select 1 from public.employees e where e.id=attendance_records.employee_id
    and (actor.role_code='super_admin' or (actor.role_code in ('company_admin','hr_manager') and (actor.company_id is null or actor.company_id=e.company_id) and (actor.branch_id is null or actor.branch_id=e.branch_id)))
   )
  )
 )
);

drop policy if exists leave_requests_employee_or_hr_read on public.leave_requests;
create policy leave_requests_employee_or_hr_read on public.leave_requests
for select to authenticated using (
 exists (
  select 1 from public.user_profiles actor
  where actor.id=(select auth.uid()) and actor.is_active=true and (
   (actor.role_code='employee' and actor.must_change_password=false and actor.employee_id=leave_requests.employee_id)
   or exists (
    select 1 from public.employees e where e.id=leave_requests.employee_id
    and (actor.role_code='super_admin' or (actor.role_code in ('company_admin','hr_manager') and (actor.company_id is null or actor.company_id=e.company_id) and (actor.branch_id is null or actor.branch_id=e.branch_id)))
   )
  )
 )
);

drop policy if exists leave_requests_hr_review on public.leave_requests;
create policy leave_requests_hr_review on public.leave_requests
for update to authenticated using (
 status='pending' and exists (
  select 1 from public.user_profiles actor join public.employees e on e.id=leave_requests.employee_id
  where actor.id=(select auth.uid()) and actor.is_active=true
  and (actor.role_code='super_admin' or (actor.role_code in ('company_admin','hr_manager') and (actor.company_id is null or actor.company_id=e.company_id) and (actor.branch_id is null or actor.branch_id=e.branch_id)))
 )
)
with check (status in ('approved','rejected') and reviewer_id=(select auth.uid()) and reviewed_at is not null);
