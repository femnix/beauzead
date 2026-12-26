create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  entity_type text not null check (entity_type in ('parent','subsidiary','planned_venture')),
  industry text,
  headquarters text,
  status text not null default 'active' check (status in ('active','planned','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete restrict,
  name text not null,
  city text,
  country text,
  address text,
  status text not null default 'active' check (status in ('active','inactive','planned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(company_id, name)
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete restrict,
  name text not null,
  description text,
  head_profile_id uuid,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(company_id, name)
);

create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  user_id text not null,
  user_id_normalized text generated always as (upper(btrim(user_id))) stored,
  auth_email text not null unique,
  full_name text not null,
  role_code text not null default 'employee'
    check (role_code in ('super_admin','company_admin','hr_manager','recruiter','finance_manager','employee')),
  company_id uuid references public.companies(id) on delete restrict,
  branch_id uuid references public.branches(id) on delete set null,
  department_id uuid references public.departments(id) on delete set null,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_profiles_user_id_format check (user_id ~ '^[A-Za-z0-9][A-Za-z0-9._-]{2,39}$'),
  constraint user_profiles_user_id_normalized_unique unique(user_id_normalized)
);

alter table public.departments
  drop constraint if exists departments_head_profile_id_fkey;
alter table public.departments
  add constraint departments_head_profile_id_fkey
  foreign key (head_profile_id) references public.user_profiles(id) on delete set null;

create table if not exists public.admin_bootstrap_state (
  singleton boolean primary key default true check (singleton),
  claim_token uuid,
  claimed_until timestamptz,
  completed_at timestamptz,
  admin_auth_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
insert into public.admin_bootstrap_state(singleton) values (true)
on conflict (singleton) do nothing;

create table if not exists public.login_rate_limits (
  key_hash text primary key,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists user_profiles_company_idx on public.user_profiles(company_id);
create index if not exists user_profiles_role_idx on public.user_profiles(role_code);
create index if not exists branches_company_idx on public.branches(company_id);
create index if not exists departments_company_idx on public.departments(company_id);
create index if not exists audit_events_created_idx on public.audit_events(created_at desc);

insert into public.companies(name, slug, entity_type, industry, headquarters, status)
values
  ('BEAUZEAD LTD','beauzead-ltd','parent','Business group','United Kingdom','active'),
  ('Metric Flux Solutions','metric-flux-solutions','subsidiary','Technology','India','active'),
  ('BZEAD','bzead','subsidiary','Digital commerce','United Kingdom / India','active'),
  ('Beauzead Logistics','beauzead-logistics','planned_venture','Global logistics','Not yet established','planned')
on conflict (slug) do nothing;

create or replace function private.has_any_role(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role_code = any(p_roles)
  );
$$;

create or replace function private.can_view_profile(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_profiles actor
    where actor.id = (select auth.uid())
      and actor.is_active = true
      and (
        actor.role_code = 'super_admin'
        or (
          actor.role_code in ('company_admin','hr_manager')
          and (actor.company_id is null or actor.company_id = p_company_id)
        )
      )
  );
$$;

revoke all on function private.has_any_role(text[]) from public, anon;
revoke all on function private.can_view_profile(uuid) from public, anon;
grant execute on function private.has_any_role(text[]) to authenticated;
grant execute on function private.can_view_profile(uuid) to authenticated;

create or replace function private.claim_admin_bootstrap(p_claim_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.admin_bootstrap_state
  set claim_token = p_claim_token,
      claimed_until = pg_catalog.now() + interval '10 minutes'
  where singleton = true
    and completed_at is null
    and (claim_token is null or claimed_until < pg_catalog.now())
    and not exists (
      select 1 from public.user_profiles p where p.role_code = 'super_admin'
    );
  return found;
end;
$$;

create or replace function private.complete_admin_bootstrap(p_claim_token uuid, p_auth_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.admin_bootstrap_state
  set completed_at = pg_catalog.now(),
      admin_auth_user_id = p_auth_user_id,
      claim_token = null,
      claimed_until = null
  where singleton = true
    and completed_at is null
    and claim_token = p_claim_token
    and exists (
      select 1 from public.user_profiles p
      where p.id = p_auth_user_id and p.role_code = 'super_admin'
    );
  return found;
end;
$$;

create or replace function private.release_admin_bootstrap(p_claim_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.admin_bootstrap_state
  set claim_token = null, claimed_until = null
  where singleton = true
    and completed_at is null
    and claim_token = p_claim_token;
  return found;
end;
$$;

create or replace function private.consume_login_limit(p_key_hash text, p_max_attempts integer default 10, p_window_minutes integer default 15)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_attempts integer;
begin
  insert into public.login_rate_limits(key_hash, window_started_at, attempts, updated_at)
  values (p_key_hash, pg_catalog.now(), 1, pg_catalog.now())
  on conflict (key_hash) do update
  set attempts = case
        when public.login_rate_limits.window_started_at < pg_catalog.now() - pg_catalog.make_interval(mins => p_window_minutes)
          then 1
        else public.login_rate_limits.attempts + 1
      end,
      window_started_at = case
        when public.login_rate_limits.window_started_at < pg_catalog.now() - pg_catalog.make_interval(mins => p_window_minutes)
          then pg_catalog.now()
        else public.login_rate_limits.window_started_at
      end,
      updated_at = pg_catalog.now()
  returning attempts into current_attempts;
  return current_attempts <= p_max_attempts;
end;
$$;

create or replace function private.reset_login_limit(p_key_hash text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.login_rate_limits where key_hash = p_key_hash;
$$;

revoke all on function private.claim_admin_bootstrap(uuid) from public, anon, authenticated;
revoke all on function private.complete_admin_bootstrap(uuid,uuid) from public, anon, authenticated;
revoke all on function private.release_admin_bootstrap(uuid) from public, anon, authenticated;
revoke all on function private.consume_login_limit(text,integer,integer) from public, anon, authenticated;
revoke all on function private.reset_login_limit(text) from public, anon, authenticated;
grant execute on function private.claim_admin_bootstrap(uuid) to service_role;
grant execute on function private.complete_admin_bootstrap(uuid,uuid) to service_role;
grant execute on function private.release_admin_bootstrap(uuid) to service_role;
grant execute on function private.consume_login_limit(text,integer,integer) to service_role;
grant execute on function private.reset_login_limit(text) to service_role;

create or replace function public.claim_admin_bootstrap(p_claim_token uuid)
returns boolean language sql security invoker set search_path = ''
as $$ select private.claim_admin_bootstrap(p_claim_token); $$;

create or replace function public.complete_admin_bootstrap(p_claim_token uuid, p_auth_user_id uuid)
returns boolean language sql security invoker set search_path = ''
as $$ select private.complete_admin_bootstrap(p_claim_token, p_auth_user_id); $$;

create or replace function public.release_admin_bootstrap(p_claim_token uuid)
returns boolean language sql security invoker set search_path = ''
as $$ select private.release_admin_bootstrap(p_claim_token); $$;

create or replace function public.consume_login_limit(p_key_hash text, p_max_attempts integer default 10, p_window_minutes integer default 15)
returns boolean language sql security invoker set search_path = ''
as $$ select private.consume_login_limit(p_key_hash, p_max_attempts, p_window_minutes); $$;

create or replace function public.reset_login_limit(p_key_hash text)
returns void language sql security invoker set search_path = ''
as $$ select private.reset_login_limit(p_key_hash); $$;

revoke all on function public.claim_admin_bootstrap(uuid) from public, anon, authenticated;
revoke all on function public.complete_admin_bootstrap(uuid,uuid) from public, anon, authenticated;
revoke all on function public.release_admin_bootstrap(uuid) from public, anon, authenticated;
revoke all on function public.consume_login_limit(text,integer,integer) from public, anon, authenticated;
revoke all on function public.reset_login_limit(text) from public, anon, authenticated;
grant execute on function public.claim_admin_bootstrap(uuid) to service_role;
grant execute on function public.complete_admin_bootstrap(uuid,uuid) to service_role;
grant execute on function public.release_admin_bootstrap(uuid) to service_role;
grant execute on function public.consume_login_limit(text,integer,integer) to service_role;
grant execute on function public.reset_login_limit(text) to service_role;

alter table public.companies enable row level security;
alter table public.branches enable row level security;
alter table public.departments enable row level security;
alter table public.user_profiles enable row level security;
alter table public.admin_bootstrap_state enable row level security;
alter table public.login_rate_limits enable row level security;
alter table public.audit_events enable row level security;

revoke all on public.admin_bootstrap_state from anon, authenticated;
revoke all on public.login_rate_limits from anon, authenticated;
revoke all on public.audit_events from anon, authenticated;
revoke all on public.user_profiles from anon, authenticated;
grant select (id, user_id, full_name, role_code, company_id, branch_id, department_id, is_active, last_login_at, created_at, updated_at)
  on public.user_profiles to authenticated;
grant select on public.companies, public.branches, public.departments to authenticated;
grant all on public.companies, public.branches, public.departments, public.user_profiles,
  public.admin_bootstrap_state, public.login_rate_limits, public.audit_events to service_role;

create policy "authenticated users can view companies"
on public.companies for select to authenticated
using (exists (select 1 from public.user_profiles p where p.id = (select auth.uid()) and p.is_active));

create policy "authenticated users can view branches"
on public.branches for select to authenticated
using (exists (select 1 from public.user_profiles p where p.id = (select auth.uid()) and p.is_active));

create policy "authenticated users can view departments"
on public.departments for select to authenticated
using (exists (select 1 from public.user_profiles p where p.id = (select auth.uid()) and p.is_active));

create policy "users can view own profile or authorised HR profiles"
on public.user_profiles for select to authenticated
using (id = (select auth.uid()) or private.can_view_profile(company_id));
