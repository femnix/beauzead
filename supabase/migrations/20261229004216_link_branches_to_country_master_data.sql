alter table public.branches
  add column if not exists country_iso2 text;

update public.branches b
set country_iso2 = c.iso2
from public.countries c
where b.country_iso2 is null
  and lower(b.country) = lower(c.name);

do $$
begin
  if exists (select 1 from public.branches where country_iso2 is null) then
    raise exception 'Every existing branch must be matched to a country before enabling country references.';
  end if;
end;
$$;

alter table public.branches
  alter column country_iso2 set not null;

alter table public.branches
  add constraint branches_country_iso2_fkey
  foreign key (country_iso2) references public.countries(iso2)
  on update cascade on delete restrict;

create or replace function private.validate_branch_country()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_country_name text;
begin
  select c.name into v_country_name
  from public.countries c
  where c.iso2 = new.country_iso2
    and c.is_active = true;

  if v_country_name is null then
    raise exception 'Select an active country.';
  end if;

  new.country := v_country_name;
  new.country_code := pg_catalog.upper(pg_catalog.btrim(new.country_code));

  if new.country_code !~ '^[A-Z]{2}$' then
    raise exception 'Branch ID country code must contain exactly two uppercase letters.';
  end if;

  return new;
end;
$$;

revoke all on function private.validate_branch_country() from public, anon, authenticated;

drop trigger if exists branches_validate_country on public.branches;
create trigger branches_validate_country
before insert or update of country_iso2, country_code
on public.branches
for each row execute function private.validate_branch_country();

grant insert (country_iso2) on public.branches to authenticated;
