alter table public.companies
  add column if not exists registration_no text,
  add column if not exists country_iso2 text;

alter table public.companies
  alter column entity_type set default 'subsidiary';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'companies_country_iso2_fkey'
      and conrelid = 'public.companies'::regclass
  ) then
    alter table public.companies
      add constraint companies_country_iso2_fkey
      foreign key (country_iso2) references public.countries(iso2)
      on update cascade on delete restrict;
  end if;
end $$;

create unique index if not exists companies_country_registration_unique
  on public.companies(country_iso2, lower(registration_no))
  where registration_no is not null and country_iso2 is not null;

insert into public.countries
  (iso2, iso3, name, phone_code, currency_code, sort_order, is_active)
values
  ('IN', 'IND', 'India', '+91', 'INR', 1, true),
  ('GB', 'GBR', 'United Kingdom', '+44', 'GBP', 2, true),
  ('US', 'USA', 'United States', '+1', 'USD', 3, true)
on conflict (iso2) do update set
  iso3 = excluded.iso3,
  name = excluded.name,
  phone_code = excluded.phone_code,
  currency_code = excluded.currency_code,
  sort_order = excluded.sort_order,
  is_active = true,
  updated_at = now();

update public.companies
set country_iso2 = case
  when slug = 'beauzead-ltd' then 'GB'
  when slug = 'metric-flux-solutions' then 'IN'
  else country_iso2
end
where slug in ('beauzead-ltd', 'metric-flux-solutions');

drop policy if exists "administrators can create companies" on public.companies;
create policy "administrators can create companies"
on public.companies
for insert
to authenticated
with check (
  exists (
    select 1
    from public.user_profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role_code in ('super_admin', 'company_admin')
  )
);
