alter table public.employees
  add column if not exists email text,
  add column if not exists phone text,
  add column if not exists job_title text,
  add column if not exists joining_date date,
  add column if not exists compensation_amount numeric(14,2),
  add column if not exists compensation_currency text,
  add column if not exists compensation_frequency text,
  add column if not exists employee_offer_id uuid;

create table if not exists public.employee_offers (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.job_applications(id) on delete restrict,
  company_id uuid not null references public.companies(id) on delete restrict,
  branch_id uuid not null references public.branches(id) on delete restrict,
  department_id uuid references public.departments(id) on delete set null,
  job_title text not null check (char_length(btrim(job_title)) between 2 and 120),
  employment_type_code text references public.employment_types(code) on update cascade on delete set null,
  work_arrangement_code text references public.work_arrangements(code) on update cascade on delete set null,
  joining_date date not null,
  compensation_amount numeric(14,2) not null check (compensation_amount > 0),
  compensation_currency text not null references public.currencies(code) on update cascade on delete restrict,
  compensation_frequency text not null check (compensation_frequency in ('annual','monthly','hourly')),
  probation_months smallint check (probation_months between 0 and 36),
  reporting_to text,
  offer_valid_until date not null,
  offer_status text not null default 'draft' check (offer_status in ('draft','sent','accepted','declined','withdrawn')),
  email_sent_at timestamptz,
  email_resend_id text,
  email_last_error text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.employees
  add constraint employees_employee_offer_id_fkey
    foreign key (employee_offer_id) references public.employee_offers(id) on delete set null;
create unique index if not exists employees_employee_offer_id_key
  on public.employees(employee_offer_id) where employee_offer_id is not null;

alter table public.job_applications
  add column if not exists employee_id uuid references public.employees(id) on delete set null;

create table if not exists public.employee_document_requests (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.job_applications(id) on delete restrict,
  company_id uuid not null references public.companies(id) on delete restrict,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  requested_documents text[] not null check (cardinality(requested_documents) between 1 and 20),
  expires_at timestamptz not null,
  email_sent_at timestamptz,
  email_resend_id text,
  email_last_error text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.employee_documents (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.employee_document_requests(id) on delete restrict,
  application_id uuid not null references public.job_applications(id) on delete restrict,
  company_id uuid not null references public.companies(id) on delete restrict,
  document_type text not null check (char_length(btrim(document_type)) between 2 and 120),
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 255),
  content_type text not null check (content_type in ('application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/jpeg','image/png')),
  size_bytes bigint not null check (size_bytes between 1 and 8388608),
  review_status text not null default 'pending' check (review_status in ('pending','approved','rejected')),
  review_notes text,
  uploaded_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null
);

create index if not exists employee_offers_company_idx on public.employee_offers(company_id, created_at desc);
create index if not exists employee_documents_application_idx on public.employee_documents(application_id, uploaded_at desc);
create index if not exists employee_documents_company_idx on public.employee_documents(company_id, uploaded_at desc);

alter table public.employee_offers enable row level security;
alter table public.employee_document_requests enable row level security;
alter table public.employee_documents enable row level security;

drop policy if exists "HR can manage employee offers in their company" on public.employee_offers;
create policy "HR can manage employee offers in their company"
on public.employee_offers for all to authenticated
using (
  exists (
    select 1 from public.job_applications a
    join public.jobs j on j.id = a.job_id
    join public.user_profiles actor on actor.id = (select auth.uid())
    where a.id = employee_offers.application_id
      and j.company_id = employee_offers.company_id
      and actor.is_active = true
      and (actor.role_code = 'super_admin' or (
        actor.role_code in ('company_admin','hr_manager','recruiter')
        and (actor.company_id is null or actor.company_id = j.company_id)
      ))
  )
)
with check (
  exists (
    select 1 from public.job_applications a
    join public.jobs j on j.id = a.job_id
    join public.user_profiles actor on actor.id = (select auth.uid())
    where a.id = employee_offers.application_id
      and j.company_id = employee_offers.company_id
      and actor.is_active = true
      and (actor.role_code = 'super_admin' or (
        actor.role_code in ('company_admin','hr_manager','recruiter')
        and (actor.company_id is null or actor.company_id = j.company_id)
      ))
  )
);

drop policy if exists "HR can manage employee document requests in their company" on public.employee_document_requests;
create policy "HR can manage employee document requests in their company"
on public.employee_document_requests for all to authenticated
using (
  exists (
    select 1 from public.jobs j
    join public.user_profiles actor on actor.id = (select auth.uid())
    where j.company_id = employee_document_requests.company_id
      and exists (select 1 from public.job_applications a where a.id = employee_document_requests.application_id and a.job_id = j.id)
      and actor.is_active = true
      and (actor.role_code = 'super_admin' or (
        actor.role_code in ('company_admin','hr_manager','recruiter')
        and (actor.company_id is null or actor.company_id = j.company_id)
      ))
  )
)
with check (
  exists (
    select 1 from public.jobs j
    join public.user_profiles actor on actor.id = (select auth.uid())
    where j.company_id = employee_document_requests.company_id
      and exists (select 1 from public.job_applications a where a.id = employee_document_requests.application_id and a.job_id = j.id)
      and actor.is_active = true
      and (actor.role_code = 'super_admin' or (
        actor.role_code in ('company_admin','hr_manager','recruiter')
        and (actor.company_id is null or actor.company_id = j.company_id)
      ))
  )
);

drop policy if exists "HR can manage employee documents in their company" on public.employee_documents;
create policy "HR can manage employee documents in their company"
on public.employee_documents for all to authenticated
using (
  exists (
    select 1 from public.job_applications a
    join public.jobs j on j.id = a.job_id
    join public.user_profiles actor on actor.id = (select auth.uid())
    where a.id = employee_documents.application_id
      and j.company_id = employee_documents.company_id
      and actor.is_active = true
      and (actor.role_code = 'super_admin' or (
        actor.role_code in ('company_admin','hr_manager','recruiter')
        and (actor.company_id is null or actor.company_id = j.company_id)
      ))
  )
)
with check (
  exists (
    select 1 from public.job_applications a
    join public.jobs j on j.id = a.job_id
    join public.user_profiles actor on actor.id = (select auth.uid())
    where a.id = employee_documents.application_id
      and j.company_id = employee_documents.company_id
      and actor.is_active = true
      and (actor.role_code = 'super_admin' or (
        actor.role_code in ('company_admin','hr_manager','recruiter')
        and (actor.company_id is null or actor.company_id = j.company_id)
      ))
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'employee-onboarding-documents',
  'employee-onboarding-documents',
  false,
  8388608,
  array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/jpeg','image/png']
)
on conflict (id) do update set public = false, file_size_limit = 8388608,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "HR can read employee onboarding files" on storage.objects;
create policy "HR can read employee onboarding files"
on storage.objects for select to authenticated
using (
  bucket_id = 'employee-onboarding-documents'
  and exists (
    select 1 from public.employee_documents d
    join public.job_applications a on a.id = d.application_id
    join public.jobs j on j.id = a.job_id
    join public.user_profiles actor on actor.id = (select auth.uid())
    where d.storage_path = storage.objects.name
      and actor.is_active = true
      and (actor.role_code = 'super_admin' or (
        actor.role_code in ('company_admin','hr_manager','recruiter')
        and (actor.company_id is null or actor.company_id = j.company_id)
      ))
  )
);

comment on table public.employee_offers is 'Formal offer terms and status for hired job applicants.';
comment on table public.employee_document_requests is 'Token-protected public upload requests for pre-employment documents.';
comment on table public.employee_documents is 'Private applicant documents uploaded through the token-protected onboarding portal.';
