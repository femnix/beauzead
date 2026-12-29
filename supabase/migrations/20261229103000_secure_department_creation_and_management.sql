alter table public.departments
  add column if not exists created_by uuid references auth.users(id) on delete set null default auth.uid();

create or replace function private.validate_department_record()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.name := pg_catalog.btrim(new.name);

  if pg_catalog.char_length(new.name) < 2 or pg_catalog.char_length(new.name) > 100 then
    raise exception 'Department name must be between 2 and 100 characters.';
  end if;

  if not exists (
    select 1
    from public.companies c
    where c.id = new.company_id
      and c.status = 'active'
  ) then
    raise exception 'Select an active company for this department.';
  end if;

  if new.head_profile_id is not null and not exists (
    select 1
    from public.user_profiles p
    where p.id = new.head_profile_id
      and p.is_active = true
      and p.company_id = new.company_id
  ) then
    raise exception 'The department head must be an active user assigned to the same company.';
  end if;

  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function private.validate_department_record() from public, anon, authenticated;

drop trigger if exists departments_validate_record on public.departments;
create trigger departments_validate_record
before insert or update of company_id, name, head_profile_id, description, status
on public.departments
for each row
execute function private.validate_department_record();

alter table public.departments enable row level security;

revoke all on public.departments from public, anon, authenticated;

grant select on public.departments to authenticated;
grant insert (company_id, name, description, head_profile_id, status)
  on public.departments to authenticated;
grant all on public.departments to service_role;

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
          actor.role_code in ('company_admin','hr_manager')
          and (actor.company_id is null or actor.company_id = departments.company_id)
        )
      )
  )
);

drop policy if exists "administrators can create departments" on public.departments;
create policy "administrators can create departments"
on public.departments
for insert
to authenticated
with check (
  exists (
    select 1
    from public.user_profiles actor
    where actor.id = (select auth.uid())
      and actor.is_active = true
      and (
        actor.role_code = 'super_admin'
        or (
          actor.role_code in ('company_admin','hr_manager')
          and (actor.company_id is null or actor.company_id = departments.company_id)
        )
      )
  )
);
