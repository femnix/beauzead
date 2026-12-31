drop policy if exists "administrators can update employees" on public.employees;

create policy "administrators can update employees"
on public.employees
for update
to authenticated
using (
  exists (
    select 1
    from public.user_profiles actor
    where actor.id = (select auth.uid())
      and actor.is_active = true
      and (
        actor.role_code = 'super_admin'
        or (
          actor.role_code in ('company_admin', 'hr_manager')
          and (actor.company_id is null or actor.company_id = employees.company_id)
        )
      )
  )
)
with check (
  exists (
    select 1
    from public.user_profiles actor
    where actor.id = (select auth.uid())
      and actor.is_active = true
      and (
        actor.role_code = 'super_admin'
        or (
          actor.role_code in ('company_admin', 'hr_manager')
          and (actor.company_id is null or actor.company_id = employees.company_id)
        )
      )
  )
);