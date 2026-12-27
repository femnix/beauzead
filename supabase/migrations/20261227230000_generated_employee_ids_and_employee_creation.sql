create table if not exists public.employee_id_configuration (
  singleton boolean primary key default true check (singleton),
  prefix text not null check (prefix ~ '^[A-Z]{3}$'),
  sequence_width integer not null default 4 check (sequence_width between 1 and 8),
  next_number integer not null default 1 check (next_number >= 1),
  updated_at timestamptz not null default now()
);

insert into public.employee_id_configuration(singleton, prefix, sequence_width, next_number)
values (true, 'BZD', 4, 1)
on conflict (singleton) do nothing;

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  employee_code text not null unique,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
  company_id uuid not null references public.companies(id) on delete restrict,
  branch_id uuid references public.branches(id) on delete set null,
  department_id uuid references public.departments(id) on delete set null,
  status text not null default 'active' check (status in ('active','inactive')),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists employees_company_idx on public.employees(company_id);
create index if not exists employees_branch_idx on public.employees(branch_id);
create index if not exists employees_department_idx on public.employees(department_id);
create index if not exists employees_created_at_idx on public.employees(created_at desc);

create or replace function private.generate_employee_code()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name_part text;
  v_prefix text;
  v_width integer;
  v_number integer;
begin
  v_name_part := pg_catalog.upper(
    pg_catalog.left(
      pg_catalog.regexp_replace(
        pg_catalog.split_part(pg_catalog.btrim(new.full_name), ' ', 1),
        '[^A-Za-z]',
        '',
        'g'
      ),
      4
    )
  );

  if v_name_part is null or v_name_part = '' then
    raise exception 'Employee name must start with at least one English letter to generate an Employee ID.';
  end if;

  update public.employee_id_configuration
  set next_number = next_number + 1,
      updated_at = pg_catalog.now()
  where singleton = true
    and next_number <= (pg_catalog.power(10, sequence_width) - 1)
  returning prefix, sequence_width, next_number - 1
    into v_prefix, v_width, v_number;

  if not found then
    raise exception 'Employee ID sequence is exhausted or not configured.';
  end if;

  new.employee_code := v_prefix || v_name_part ||
    pg_catalog.lpad(v_number::text, v_width, '0');

  return new;
end;
$$;

revoke all on function private.generate_employee_code() from public, anon, authenticated;

drop trigger if exists employees_generate_employee_code on public.employees;
create trigger employees_generate_employee_code
before insert on public.employees
for each row
execute function private.generate_employee_code();

create or replace function private.protect_employee_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.employee_code is distinct from old.employee_code then
    raise exception 'Employee ID cannot be changed after creation.';
  end if;
  return new;
end;
$$;

revoke all on function private.protect_employee_code() from public, anon, authenticated;

drop trigger if exists employees_protect_employee_code on public.employees;
create trigger employees_protect_employee_code
before update of employee_code on public.employees
for each row
execute function private.protect_employee_code();

create or replace function private.validate_employee_organisation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.companies c
    where c.id = new.company_id and c.status = 'active'
  ) then
    raise exception 'Select an active company for this employee.';
  end if;

  if new.branch_id is not null and not exists (
    select 1 from public.branches b
    where b.id = new.branch_id
      and b.company_id = new.company_id
      and b.status = 'active'
  ) then
    raise exception 'The selected branch must be active and belong to the selected company.';
  end if;

  if new.department_id is not null and not exists (
    select 1 from public.departments d
    where d.id = new.department_id
      and d.company_id = new.company_id
      and d.status = 'active'
  ) then
    raise exception 'The selected department must be active and belong to the selected company.';
  end if;

  return new;
end;
$$;

revoke all on function private.validate_employee_organisation() from public, anon, authenticated;

drop trigger if exists employees_validate_organisation on public.employees;
create trigger employees_validate_organisation
before insert or update of company_id, branch_id, department_id on public.employees
for each row
execute function private.validate_employee_organisation();

alter table public.employee_id_configuration enable row level security;
revoke all on public.employee_id_configuration from public, anon, authenticated;
grant all on public.employee_id_configuration to service_role;

alter table public.employees enable row level security;
revoke all on public.employees from anon, authenticated;
grant select on public.employees to authenticated;
grant insert (full_name, company_id, branch_id, department_id, status)
  on public.employees to authenticated;
grant all on public.employees to service_role;

drop policy if exists "administrators can view employees" on public.employees;
create policy "administrators can view employees"
on public.employees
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
          and (actor.company_id is null or actor.company_id = employees.company_id)
        )
      )
  )
);

drop policy if exists "administrators can create employees" on public.employees;
create policy "administrators can create employees"
on public.employees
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
          and (actor.company_id is null or actor.company_id = employees.company_id)
        )
      )
  )
);
