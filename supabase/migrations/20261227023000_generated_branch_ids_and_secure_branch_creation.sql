create table if not exists public.branch_id_configuration (
  singleton boolean primary key default true check (singleton),
  prefix text not null check (prefix ~ '^[A-Z]{3}$'),
  sequence_width integer not null default 4 check (sequence_width between 1 and 8),
  next_number integer not null default 1 check (next_number >= 1),
  updated_at timestamptz not null default now()
);

insert into public.branch_id_configuration(singleton, prefix, sequence_width, next_number)
values (true, 'BZD', 4, 2)
on conflict (singleton) do nothing;

alter table public.branches
  add column if not exists branch_code text,
  add column if not exists country_code text;

update public.branches
set country_code = 'UK',
    branch_code = 'BZDUK0001',
    updated_at = now()
where is_head_office = true
  and branch_code is null;

do $$
begin
  if exists (
    select 1 from public.branches
    where branch_code is null or country_code is null
  ) then
    raise exception 'Existing branches need country_code and branch_code values before enabling generated branch IDs.';
  end if;
end;
$$;

alter table public.branches
  alter column branch_code set not null,
  alter column country_code set not null;

alter table public.branches
  drop constraint if exists branches_country_code_format_check;
alter table public.branches
  add constraint branches_country_code_format_check
  check (country_code ~ '^[A-Z]{2}$');

create unique index if not exists branches_branch_code_uidx
  on public.branches(branch_code);

update public.branch_id_configuration config
set next_number = greatest(
  config.next_number,
  coalesce((
    select max(right(branch_code, config.sequence_width)::integer) + 1
    from public.branches
    where branch_code is not null
      and branch_code ~ ('^' || config.prefix || '[A-Z]{2}[0-9]{' || config.sequence_width || '}$')
  ), 1)
),
updated_at = now()
where singleton = true;

create or replace function private.generate_branch_code()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prefix text;
  v_width integer;
  v_number integer;
begin
  if new.country_code is null or upper(btrim(new.country_code)) !~ '^[A-Z]{2}$' then
    raise exception 'A valid two-letter country short code is required for every branch.';
  end if;

  update public.branch_id_configuration
  set next_number = next_number + 1,
      updated_at = pg_catalog.now()
  where singleton = true
    and next_number <= (power(10, sequence_width) - 1)
  returning prefix, sequence_width, next_number - 1
    into v_prefix, v_width, v_number;

  if not found then
    raise exception 'Branch ID sequence is exhausted or not configured.';
  end if;

  new.country_code := upper(btrim(new.country_code));
  new.branch_code := v_prefix || new.country_code ||
    pg_catalog.lpad(v_number::text, v_width, '0');

  return new;
end;
$$;

revoke all on function private.generate_branch_code() from public, anon, authenticated;

drop trigger if exists branches_generate_branch_code on public.branches;
create trigger branches_generate_branch_code
before insert on public.branches
for each row
execute function private.generate_branch_code();

create or replace function private.protect_branch_identifier()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.branch_code is distinct from old.branch_code
     or new.country_code is distinct from old.country_code then
    raise exception 'Branch ID and its country code cannot be changed after creation.';
  end if;
  return new;
end;
$$;

revoke all on function private.protect_branch_identifier() from public, anon, authenticated;

drop trigger if exists branches_protect_branch_identifier on public.branches;
create trigger branches_protect_branch_identifier
before update of branch_code, country_code on public.branches
for each row
execute function private.protect_branch_identifier();

alter table public.branch_id_configuration enable row level security;
revoke all on public.branch_id_configuration from public, anon, authenticated;
grant all on public.branch_id_configuration to service_role;

revoke all on public.branches from anon, authenticated;
grant select on public.branches to authenticated;
grant insert (company_id, name, city, country, address, status, country_code)
  on public.branches to authenticated;

drop policy if exists "administrators can create branches" on public.branches;
create policy "administrators can create branches"
on public.branches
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
          actor.role_code = 'company_admin'
          and actor.company_id = branches.company_id
        )
      )
  )
  and exists (
    select 1 from public.companies company
    where company.id = branches.company_id
      and company.status = 'active'
  )
  and coalesce(branches.is_head_office, false) = false
);
