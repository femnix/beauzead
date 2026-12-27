alter table public.branches
  add column if not exists is_head_office boolean not null default false;

create unique index if not exists branches_one_head_office_per_company_uidx
  on public.branches(company_id)
  where is_head_office = true;

insert into public.branches (
  company_id, name, city, country, address, status, is_head_office
)
select
  c.id, 'Head Office', null, 'United Kingdom', null, 'active', true
from public.companies c
where c.slug = 'beauzead-ltd'
on conflict (company_id, name) do update
set is_head_office = true,
    status = 'active',
    country = coalesce(public.branches.country, excluded.country),
    updated_at = now();

create or replace function public.enforce_super_admin_head_office()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_branch_company_id uuid;
  v_is_head_office boolean;
  v_branch_status text;
  v_company_status text;
  v_entity_type text;
begin
  if new.role_code <> 'super_admin' then
    return new;
  end if;

  if new.company_id is null or new.branch_id is null then
    raise exception 'Super Admin must be assigned to the BEAUZEAD LTD Head Office.';
  end if;

  select b.company_id, b.is_head_office, b.status, c.status, c.entity_type
    into v_branch_company_id, v_is_head_office, v_branch_status, v_company_status, v_entity_type
  from public.branches b
  join public.companies c on c.id = b.company_id
  where b.id = new.branch_id;

  if not found
     or v_is_head_office is distinct from true
     or v_branch_status <> 'active'
     or v_company_status <> 'active'
     or v_entity_type <> 'parent'
     or new.company_id is distinct from v_branch_company_id then
    raise exception 'Super Admin must belong to an active Head Office branch of the parent company.';
  end if;

  return new;
end;
$$;

drop trigger if exists user_profiles_super_admin_head_office_guard
  on public.user_profiles;

create trigger user_profiles_super_admin_head_office_guard
before insert or update of role_code, company_id, branch_id
on public.user_profiles
for each row
execute function public.enforce_super_admin_head_office();

create or replace function public.protect_super_admin_head_office()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.user_profiles p
    where p.role_code = 'super_admin'
      and p.branch_id = old.id
  ) then
    if tg_op = 'DELETE'
       or new.is_head_office is distinct from true
       or new.status <> 'active'
       or new.company_id is distinct from old.company_id then
      raise exception 'This Head Office is assigned to a Super Admin and cannot be removed, deactivated, or reassigned.';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists branches_protect_super_admin_head_office
  on public.branches;

create trigger branches_protect_super_admin_head_office
before update or delete
on public.branches
for each row
execute function public.protect_super_admin_head_office();

do $$
declare
  v_company_id uuid;
  v_branch_id uuid;
  v_admin_count integer;
begin
  select id into v_company_id
  from public.companies
  where slug = 'beauzead-ltd'
    and entity_type = 'parent'
    and status = 'active';

  if v_company_id is null then
    raise exception 'Active BEAUZEAD LTD parent company record was not found.';
  end if;

  select id into v_branch_id
  from public.branches
  where company_id = v_company_id
    and is_head_office = true
    and status = 'active';

  if v_branch_id is null then
    raise exception 'Could not create or locate the BEAUZEAD LTD Head Office branch.';
  end if;

  select count(*) into v_admin_count
  from public.user_profiles
  where role_code = 'super_admin';

  if v_admin_count < 1 then
    raise exception 'No Super Admin profile was found to assign to Head Office.';
  end if;

  update public.user_profiles
  set company_id = v_company_id,
      branch_id = v_branch_id,
      updated_at = now()
  where role_code = 'super_admin';

  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  select p.id,
         'super_admin_assigned_to_head_office',
         'branch',
         v_branch_id::text,
         jsonb_build_object(
           'company_slug', 'beauzead-ltd',
           'branch_name', 'Head Office',
           'country', 'United Kingdom'
         )
  from public.user_profiles p
  where p.role_code = 'super_admin';
end;
$$;
