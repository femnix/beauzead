alter table public.employees
  add column if not exists designation_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'employees_designation_id_fkey'
      and conrelid = 'public.employees'::regclass
  ) then
    alter table public.employees
      add constraint employees_designation_id_fkey
      foreign key (designation_id) references public.designations(id)
      on update cascade on delete restrict;
  end if;
end $$;

create index if not exists employees_designation_id_idx
  on public.employees(designation_id);

update public.employees e
set designation_id = d.id
from public.designations d
where e.designation_id is null
  and lower(trim(e.job_title)) = lower(trim(d.name))
  and d.is_active = true;
