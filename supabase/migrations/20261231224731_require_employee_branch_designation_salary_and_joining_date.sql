alter table public.employees
  alter column branch_id set not null,
  alter column job_title set not null,
  alter column joining_date set not null,
  alter column compensation_amount set not null,
  alter column compensation_currency set not null,
  alter column compensation_frequency set not null;

alter table public.employees
  drop constraint if exists employees_compensation_frequency_check,
  add constraint employees_compensation_frequency_check
    check (compensation_frequency in ('hourly', 'weekly', 'monthly')),
  drop constraint if exists employees_compensation_amount_check,
  add constraint employees_compensation_amount_check
    check (compensation_amount >= 0),
  drop constraint if exists employees_compensation_currency_check,
  add constraint employees_compensation_currency_check
    check (compensation_currency ~ '^[A-Z]{3}$');

create or replace function public.validate_employee_branch_company()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.branches b
    where b.id = new.branch_id
      and b.company_id = new.company_id
  ) then
    raise exception 'Selected branch must belong to the selected company.';
  end if;
  return new;
end;
$$;

drop trigger if exists employees_validate_branch_company on public.employees;
create trigger employees_validate_branch_company
before insert or update of branch_id, company_id
on public.employees
for each row
execute function public.validate_employee_branch_company();

comment on column public.employees.job_title is 'Employee designation.';
comment on column public.employees.compensation_amount is 'Salary amount per the selected compensation frequency.';
comment on column public.employees.compensation_frequency is 'Salary basis: hourly, weekly, or monthly.';