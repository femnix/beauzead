create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 3 and 120),
  description text not null check (char_length(btrim(description)) between 20 and 10000),
  requirements text,
  company_id uuid not null references public.companies(id) on delete restrict,
  department_id uuid references public.departments(id) on delete set null,
  location text not null check (char_length(btrim(location)) between 2 and 160),
  employment_type text not null default 'full_time'
    check (employment_type in ('full_time','part_time','contract','temporary','internship')),
  workplace_type text not null default 'on_site'
    check (workplace_type in ('on_site','hybrid','remote')),
  openings integer not null default 1 check (openings between 1 and 1000),
  salary_min numeric(12,2),
  salary_max numeric(12,2),
  currency_code text,
  application_deadline date,
  applicant_count integer not null default 0 check (applicant_count >= 0),
  status text not null default 'draft'
    check (status in ('draft','open','closed','filled')),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint jobs_salary_range_check check (
    salary_min is null or salary_max is null or salary_max >= salary_min
  ),
  constraint jobs_currency_code_check check (
    (salary_min is null and salary_max is null and currency_code is null)
    or currency_code ~ '^[A-Z]{3}$'
  )
);

create index if not exists jobs_company_idx on public.jobs(company_id);
create index if not exists jobs_department_idx on public.jobs(department_id);
create index if not exists jobs_status_idx on public.jobs(status);
create index if not exists jobs_created_at_idx on public.jobs(created_at desc);

create or replace function private.validate_job_organisation()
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
    raise exception 'Select an active company for this job.';
  end if;

  if new.department_id is not null and not exists (
    select 1 from public.departments d
    where d.id = new.department_id
      and d.company_id = new.company_id
      and d.status = 'active'
  ) then
    raise exception 'The selected department must be active and belong to the selected company.';
  end if;

  if new.status = 'open' and new.published_at is null then
    new.published_at := pg_catalog.now();
  end if;

  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function private.validate_job_organisation() from public, anon, authenticated;

drop trigger if exists jobs_validate_organisation on public.jobs;
create trigger jobs_validate_organisation
before insert or update of company_id, department_id, status on public.jobs
for each row
execute function private.validate_job_organisation();

alter table public.jobs enable row level security;
revoke all on public.jobs from public, anon, authenticated;
grant select on public.jobs to authenticated;
grant insert (
  title, description, requirements, company_id, department_id, location,
  employment_type, workplace_type, openings, salary_min, salary_max,
  currency_code, application_deadline, status
) on public.jobs to authenticated;
grant all on public.jobs to service_role;

drop policy if exists "recruitment admins can view jobs" on public.jobs;
create policy "recruitment admins can view jobs"
on public.jobs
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
          and (actor.company_id is null or actor.company_id = jobs.company_id)
        )
      )
  )
);

drop policy if exists "recruitment admins can create jobs" on public.jobs;
create policy "recruitment admins can create jobs"
on public.jobs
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
          actor.role_code in ('company_admin','hr_manager','recruiter')
          and (actor.company_id is null or actor.company_id = jobs.company_id)
        )
      )
  )
);
