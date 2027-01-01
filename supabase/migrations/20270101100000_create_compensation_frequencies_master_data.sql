create table if not exists public.compensation_frequencies (
 code text primary key,
 name text not null unique,
 sort_order integer not null default 100,
 is_active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint compensation_frequencies_code_format check (code ~ '^[a-z][a-z0-9_]{1,29}$')
);
insert into public.compensation_frequencies(code,name,sort_order)
values ('hourly','Hourly',10),('weekly','Weekly',20),('monthly','Monthly',30),('annual','Annually',40)
on conflict (code) do update set name=excluded.name,sort_order=excluded.sort_order;
alter table public.compensation_frequencies enable row level security;
grant select,insert,update,delete on public.compensation_frequencies to authenticated;
drop policy if exists compensation_frequencies_active_read on public.compensation_frequencies;
drop policy if exists compensation_frequencies_super_admin_manage on public.compensation_frequencies;
create policy compensation_frequencies_active_read on public.compensation_frequencies
for select to authenticated using (is_active=true or private.is_super_admin_master_data());
create policy compensation_frequencies_super_admin_manage on public.compensation_frequencies
for all to authenticated using (private.is_super_admin_master_data()) with check (private.is_super_admin_master_data());
