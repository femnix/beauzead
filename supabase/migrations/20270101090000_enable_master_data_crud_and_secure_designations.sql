-- Master data manager CRUD grants and designation access.
-- Existing row-level policies remain the authorization boundary for the HR catalogs.

grant select, insert, update, delete on table
  public.countries,
  public.currencies,
  public.job_categories,
  public.employee_types,
  public.work_shifts,
  public.leave_types,
  public.education_levels,
  public.marital_statuses,
  public.employment_types,
  public.work_arrangements
to authenticated;

-- Remove the broad default privileges previously present on designations.
revoke all on table public.designations from anon, authenticated;
grant select, insert, update, delete on table public.designations to authenticated;

drop policy if exists designations_authenticated_read on public.designations;
drop policy if exists designations_active_users_read on public.designations;
drop policy if exists designations_super_admin_manage on public.designations;

create policy designations_active_users_read
on public.designations for select to authenticated
using (is_active = true or private.is_super_admin_master_data());

create policy designations_super_admin_manage
on public.designations for all to authenticated
using (private.is_super_admin_master_data())
with check (private.is_super_admin_master_data());
