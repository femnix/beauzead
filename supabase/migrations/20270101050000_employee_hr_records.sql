create table if not exists public.employee_hr_documents (
 id uuid primary key default gen_random_uuid(),
 employee_id uuid not null references public.employees(id) on delete cascade,
 company_id uuid not null references public.companies(id) on delete cascade,
 document_type text not null check (document_type in ('address_proof','educational_certificate','experience_certificate','photo','identity_proof','other')),
 file_name text not null check (char_length(file_name) between 1 and 255),
 storage_path text not null unique,
 content_type text not null check (content_type in ('application/pdf','image/jpeg','image/png')),
 size_bytes bigint not null check (size_bytes between 1 and 10485760),
 review_status text not null default 'pending' check (review_status in ('pending','approved','rejected')),
 review_notes text,
 uploaded_by uuid not null references auth.users(id),
 uploaded_at timestamptz not null default now(),
 reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz
);
create index if not exists employee_hr_documents_employee_idx on public.employee_hr_documents(employee_id,uploaded_at desc);
create table if not exists public.employee_bank_details (
 id uuid primary key default gen_random_uuid(),
 employee_id uuid not null unique references public.employees(id) on delete cascade,
 company_id uuid not null references public.companies(id) on delete cascade,
 account_holder_name text not null check(char_length(btrim(account_holder_name)) between 2 and 120),
 bank_name text not null check(char_length(btrim(bank_name)) between 2 and 120),
 account_number text not null check(char_length(regexp_replace(account_number,'\s','','g')) between 4 and 34),
 routing_code text, iban text, swift_bic text, bank_branch text,
 currency_code text not null references public.currencies(code),
 status text not null default 'pending' check(status in ('pending','verified','rejected')),
 employee_submitted_at timestamptz,
 reviewed_by uuid references auth.users(id), reviewed_at timestamptz, review_notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists employee_bank_details_company_idx on public.employee_bank_details(company_id);
create table if not exists public.employee_hr_requests (
 id uuid primary key default gen_random_uuid(),
 employee_id uuid not null references public.employees(id) on delete cascade,
 company_id uuid not null references public.companies(id) on delete cascade,
 request_type text not null check(request_type in ('documents','bank_details')),
 requested_items text[] not null default '{}', message text,
 status text not null default 'pending' check(status in ('pending','fulfilled','cancelled')),
 requested_by uuid not null references auth.users(id), requested_at timestamptz not null default now(), fulfilled_at timestamptz
);
create index if not exists employee_hr_requests_employee_idx on public.employee_hr_requests(employee_id,requested_at desc);
alter table public.employee_hr_documents enable row level security;
alter table public.employee_bank_details enable row level security;
alter table public.employee_hr_requests enable row level security;
create policy "HR can manage employee HR documents" on public.employee_hr_documents for all to authenticated using(private.can_view_profile(company_id)) with check(private.can_view_profile(company_id));
create policy "Employees can view own HR documents" on public.employee_hr_documents for select to authenticated using(exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.employee_id=employee_hr_documents.employee_id and p.role_code='employee' and p.is_active=true));
create policy "Employees can upload own HR documents" on public.employee_hr_documents for insert to authenticated with check(uploaded_by=(select auth.uid()) and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.employee_id=employee_hr_documents.employee_id and p.company_id=employee_hr_documents.company_id and p.role_code='employee' and p.is_active=true));
create policy "HR can manage employee bank details" on public.employee_bank_details for all to authenticated using(private.can_view_profile(company_id)) with check(private.can_view_profile(company_id));
create policy "Employees can view own bank details" on public.employee_bank_details for select to authenticated using(exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.employee_id=employee_bank_details.employee_id and p.role_code='employee' and p.is_active=true));
create policy "Employees can submit own bank details" on public.employee_bank_details for insert to authenticated with check(exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.employee_id=employee_bank_details.employee_id and p.company_id=employee_bank_details.company_id and p.role_code='employee' and p.is_active=true));
create policy "Employees can update own bank details" on public.employee_bank_details for update to authenticated using(exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.employee_id=employee_bank_details.employee_id and p.role_code='employee' and p.is_active=true)) with check(exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.employee_id=employee_bank_details.employee_id and p.company_id=employee_bank_details.company_id and p.role_code='employee' and p.is_active=true));
create policy "HR can manage employee HR requests" on public.employee_hr_requests for all to authenticated using(private.can_view_profile(company_id)) with check(private.can_view_profile(company_id));
create policy "Employees can view own HR requests" on public.employee_hr_requests for select to authenticated using(exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.employee_id=employee_hr_requests.employee_id and p.role_code='employee' and p.is_active=true));
grant select,insert,update,delete on public.employee_hr_documents to authenticated;
grant select,insert,update on public.employee_bank_details to authenticated;
grant select,insert,update,delete on public.employee_hr_requests to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('employee-hr-records','employee-hr-records',false,10485760,array['application/pdf','image/jpeg','image/png']) on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=array['application/pdf','image/jpeg','image/png'];
create policy "HR can manage employee HR files" on storage.objects for all to authenticated using(bucket_id='employee-hr-records' and exists(select 1 from public.employees e where e.id::text=split_part(name,'/',1) and private.can_view_profile(e.company_id))) with check(bucket_id='employee-hr-records' and exists(select 1 from public.employees e where e.id::text=split_part(name,'/',1) and private.can_view_profile(e.company_id)));
create policy "Employees can access own HR files" on storage.objects for all to authenticated using(bucket_id='employee-hr-records' and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.employee_id::text=split_part(name,'/',1) and p.role_code='employee' and p.is_active=true)) with check(bucket_id='employee-hr-records' and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.employee_id::text=split_part(name,'/',1) and p.role_code='employee' and p.is_active=true));
