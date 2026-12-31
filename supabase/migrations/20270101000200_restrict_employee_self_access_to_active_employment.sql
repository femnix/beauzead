drop policy if exists "employees can view own employee record" on public.employees;
create policy "employees can view own employee record"
on public.employees
for select
to authenticated
using (
  status = 'active'
  and exists (
    select 1
    from public.user_profiles actor
    where actor.id = (select auth.uid())
      and actor.employee_id = employees.id
      and actor.role_code = 'employee'
      and actor.is_active = true
      and actor.must_change_password = false
  )
);