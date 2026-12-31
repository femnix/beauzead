alter table public.user_profiles
  add column if not exists employee_id uuid references public.employees(id) on delete set null,
  add column if not exists must_change_password boolean not null default false;

create unique index if not exists user_profiles_employee_id_unique
  on public.user_profiles (employee_id)
  where employee_id is not null;

drop policy if exists "employees can view own employee record" on public.employees;
create policy "employees can view own employee record"
on public.employees
for select
to authenticated
using (
  exists (
    select 1
    from public.user_profiles actor
    where actor.id = (select auth.uid())
      and actor.employee_id = employees.id
      and actor.role_code = 'employee'
      and actor.is_active = true
      and actor.must_change_password = false
  )
);

comment on column public.user_profiles.employee_id is 'Employee record linked to this authenticated employee account.';
comment on column public.user_profiles.must_change_password is 'When true, the account must change its administrator-issued temporary password before accessing employee data.';
