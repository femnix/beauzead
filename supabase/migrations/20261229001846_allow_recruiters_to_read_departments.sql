drop policy if exists "authenticated users can view departments" on public.departments;
create policy "authenticated users can view departments"
on public.departments
for select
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
          actor.role_code in ('company_admin','hr_manager','recruiter')
          and (actor.company_id is null or actor.company_id = departments.company_id)
        )
      )
  )
);
