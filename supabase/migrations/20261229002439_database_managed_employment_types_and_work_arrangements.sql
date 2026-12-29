create table if not exists public.employment_types (
  code text primary key check (code ~ '^[a-z][a-z0-9_]{1,39}$'),
  label text not null unique check (char_length(btrim(label)) between 2 and 80),
  description text,
  sort_order integer not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.work_arrangements (
  code text primary key check (code ~ '^[a-z][a-z0-9_]{1,39}$'),
  label text not null unique check (char_length(btrim(label)) between 2 and 80),
  description text,
  sort_order integer not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.employment_types(code,label,description,sort_order)
values
  ('full_time','Full-time','A regular full-time employment position.',10),
  ('part_time','Part-time','An employment position with reduced working hours.',20),
  ('contract','Contract','A role engaged for a defined contract period or deliverable.',30),
  ('temporary','Temporary','A short-term or fixed-duration employment position.',40),
  ('internship','Internship','A structured work experience or training placement.',50)
on conflict (code) do update
set label=excluded.label,
    description=excluded.description,
    sort_order=excluded.sort_order,
    updated_at=now();

insert into public.work_arrangements(code,label,description,sort_order)
values
  ('on_site','On-site','Work is performed at the designated workplace.',10),
  ('hybrid','Hybrid','Work is split between the workplace and remote locations.',20),
  ('remote','Remote','Work is performed remotely, outside the designated workplace.',30)
on conflict (code) do update
set label=excluded.label,
    description=excluded.description,
    sort_order=excluded.sort_order,
    updated_at=now();

create index if not exists employment_types_active_order_idx
  on public.employment_types(is_active,sort_order,label);
create index if not exists work_arrangements_active_order_idx
  on public.work_arrangements(is_active,sort_order,label);

create or replace function private.set_catalog_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function private.set_catalog_updated_at() from public, anon, authenticated;

drop trigger if exists employment_types_set_updated_at on public.employment_types;
create trigger employment_types_set_updated_at
before update on public.employment_types
for each row execute function private.set_catalog_updated_at();

drop trigger if exists work_arrangements_set_updated_at on public.work_arrangements;
create trigger work_arrangements_set_updated_at
before update on public.work_arrangements
for each row execute function private.set_catalog_updated_at();

create or replace function private.validate_job_classifications()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.employment_types t
    where t.code = new.employment_type and t.is_active = true
  ) then
    raise exception 'Select an active employment type.';
  end if;

  if not exists (
    select 1 from public.work_arrangements w
    where w.code = new.workplace_type and w.is_active = true
  ) then
    raise exception 'Select an active work arrangement.';
  end if;

  return new;
end;
$$;

revoke all on function private.validate_job_classifications() from public, anon, authenticated;

drop trigger if exists jobs_validate_classifications on public.jobs;
create trigger jobs_validate_classifications
before insert or update of employment_type, workplace_type
on public.jobs
for each row execute function private.validate_job_classifications();

alter table public.jobs
  drop constraint if exists jobs_employment_type_check,
  drop constraint if exists jobs_workplace_type_check;

alter table public.jobs
  add constraint jobs_employment_type_fkey
    foreign key (employment_type) references public.employment_types(code)
    on update cascade on delete restrict,
  add constraint jobs_workplace_type_fkey
    foreign key (workplace_type) references public.work_arrangements(code)
    on update cascade on delete restrict;

alter table public.employment_types enable row level security;
alter table public.work_arrangements enable row level security;

revoke all on public.employment_types from public, anon, authenticated;
revoke all on public.work_arrangements from public, anon, authenticated;

grant select on public.employment_types to authenticated;
grant insert (code,label,description,sort_order,is_active)
  on public.employment_types to authenticated;
grant update (label,description,sort_order,is_active)
  on public.employment_types to authenticated;
grant delete on public.employment_types to authenticated;
grant all on public.employment_types to service_role;

grant select on public.work_arrangements to authenticated;
grant insert (code,label,description,sort_order,is_active)
  on public.work_arrangements to authenticated;
grant update (label,description,sort_order,is_active)
  on public.work_arrangements to authenticated;
grant delete on public.work_arrangements to authenticated;
grant all on public.work_arrangements to service_role;

drop policy if exists "recruitment admins can view employment types" on public.employment_types;
create policy "recruitment admins can view employment types"
on public.employment_types
for select to authenticated
using (
  exists (
    select 1 from public.user_profiles actor
    where actor.id=(select auth.uid())
      and actor.is_active=true
      and actor.role_code in ('super_admin','company_admin','hr_manager','recruiter')
  )
);

drop policy if exists "super admins manage employment types" on public.employment_types;
create policy "super admins manage employment types"
on public.employment_types
for all to authenticated
using (
  exists (
    select 1 from public.user_profiles actor
    where actor.id=(select auth.uid())
      and actor.is_active=true
      and actor.role_code='super_admin'
  )
)
with check (
  exists (
    select 1 from public.user_profiles actor
    where actor.id=(select auth.uid())
      and actor.is_active=true
      and actor.role_code='super_admin'
  )
);

drop policy if exists "recruitment admins can view work arrangements" on public.work_arrangements;
create policy "recruitment admins can view work arrangements"
on public.work_arrangements
for select to authenticated
using (
  exists (
    select 1 from public.user_profiles actor
    where actor.id=(select auth.uid())
      and actor.is_active=true
      and actor.role_code in ('super_admin','company_admin','hr_manager','recruiter')
  )
);

drop policy if exists "super admins manage work arrangements" on public.work_arrangements;
create policy "super admins manage work arrangements"
on public.work_arrangements
for all to authenticated
using (
  exists (
    select 1 from public.user_profiles actor
    where actor.id=(select auth.uid())
      and actor.is_active=true
      and actor.role_code='super_admin'
  )
)
with check (
  exists (
    select 1 from public.user_profiles actor
    where actor.id=(select auth.uid())
      and actor.is_active=true
      and actor.role_code='super_admin'
  )
);
