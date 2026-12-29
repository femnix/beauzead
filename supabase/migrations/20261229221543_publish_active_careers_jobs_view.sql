create or replace view public.public_careers_jobs
with (security_barrier = true)
as
select
  j.id,
  j.title,
  j.description,
  j.requirements,
  j.location,
  j.employment_type,
  coalesce(et.label, initcap(replace(j.employment_type, '_', ' '))) as employment_type_label,
  j.workplace_type,
  coalesce(wa.label, initcap(replace(j.workplace_type, '_', ' '))) as workplace_type_label,
  j.openings,
  j.salary_min,
  j.salary_max,
  j.currency_code,
  cur.symbol as currency_symbol,
  j.application_deadline,
  j.published_at,
  c.name as company_name,
  d.name as department_name,
  jc.name as job_category_name
from public.jobs j
join public.companies c on c.id = j.company_id
left join public.departments d
  on d.id = j.department_id
 and d.company_id = j.company_id
left join public.employment_types et on et.code = j.employment_type
left join public.work_arrangements wa on wa.code = j.workplace_type
left join public.currencies cur on cur.code = j.currency_code
left join public.job_categories jc on jc.code = j.job_category_code
where j.status = 'open'
  and j.published_at is not null
  and (j.application_deadline is null or j.application_deadline >= current_date)
  and c.status = 'active';

grant select on public.public_careers_jobs to anon, authenticated;
comment on view public.public_careers_jobs is
  'Public-safe careers listing. Only published, open, non-expired vacancies for active companies are exposed.';
notify pgrst, 'reload schema';
