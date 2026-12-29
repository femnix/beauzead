create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete restrict,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  email text not null check (char_length(email) between 5 and 254),
  phone text not null check (char_length(btrim(phone)) between 7 and 30),
  cv_path text not null unique,
  cv_file_name text not null check (char_length(cv_file_name) between 1 and 255),
  cv_content_type text not null check (cv_content_type in (
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  )),
  cv_size_bytes bigint not null check (cv_size_bytes between 1 and 5242880),
  status text not null default 'submitted'
    check (status in ('submitted','reviewing','shortlisted','rejected','hired')),
  internal_notes text,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists job_applications_one_per_job_email
  on public.job_applications (job_id, lower(email));
create index if not exists job_applications_job_created_idx
  on public.job_applications (job_id, created_at desc);
create index if not exists job_applications_status_created_idx
  on public.job_applications (status, created_at desc);

alter table public.job_applications enable row level security;
revoke all on public.job_applications from anon;
revoke all on public.job_applications from authenticated;
grant select on public.job_applications to authenticated;
grant update (status, internal_notes) on public.job_applications to authenticated;
grant all on public.job_applications to service_role;

drop policy if exists "HR can view job applications in their company" on public.job_applications;
create policy "HR can view job applications in their company"
on public.job_applications
for select
to authenticated
using (
  exists (
    select 1
    from public.jobs j
    join public.user_profiles actor on actor.id = (select auth.uid())
    where j.id = job_applications.job_id
      and actor.is_active = true
      and (
        actor.role_code = 'super_admin'
        or (
          actor.role_code in ('company_admin','hr_manager','recruiter')
          and (actor.company_id is null or actor.company_id = j.company_id)
        )
      )
  )
);

drop policy if exists "HR can update application review fields in their company" on public.job_applications;
create policy "HR can update application review fields in their company"
on public.job_applications
for update
to authenticated
using (
  exists (
    select 1
    from public.jobs j
    join public.user_profiles actor on actor.id = (select auth.uid())
    where j.id = job_applications.job_id
      and actor.is_active = true
      and (
        actor.role_code = 'super_admin'
        or (
          actor.role_code in ('company_admin','hr_manager','recruiter')
          and (actor.company_id is null or actor.company_id = j.company_id)
        )
      )
  )
)
with check (
  exists (
    select 1
    from public.jobs j
    join public.user_profiles actor on actor.id = (select auth.uid())
    where j.id = job_applications.job_id
      and actor.is_active = true
      and (
        actor.role_code = 'super_admin'
        or (
          actor.role_code in ('company_admin','hr_manager','recruiter')
          and (actor.company_id is null or actor.company_id = j.company_id)
        )
      )
  )
);

create or replace function private.prepare_job_application()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  new.full_name := btrim(new.full_name);
  new.email := lower(btrim(new.email));
  new.phone := btrim(new.phone);
  new.cv_file_name := btrim(new.cv_file_name);

  if not exists (
    select 1
    from public.public_careers_jobs visible_job
    where visible_job.id = new.job_id
  ) then
    raise exception 'This vacancy is no longer accepting applications.'
      using errcode = '23514';
  end if;

  if new.cv_path !~ (
    '^' || new.id::text || '/[0-9a-fA-F-]{36}\.(pdf|doc|docx)$'
  ) then
    raise exception 'Invalid CV storage path.' using errcode = '23514';
  end if;

  new.updated_at := now();
  return new;
end;
$function$;

create or replace function private.update_job_application_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  new.updated_at := now();
  if new.status is distinct from old.status then
    new.reviewed_at := now();
    new.reviewed_by := (select auth.uid());
  end if;
  return new;
end;
$function$;

create or replace function private.increment_job_applicant_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  update public.jobs
  set applicant_count = applicant_count + 1,
      updated_at = now()
  where id = new.job_id;
  return new;
end;
$function$;

drop trigger if exists job_applications_prepare on public.job_applications;
create trigger job_applications_prepare
before insert on public.job_applications
for each row execute function private.prepare_job_application();

drop trigger if exists job_applications_review_update on public.job_applications;
create trigger job_applications_review_update
before update on public.job_applications
for each row execute function private.update_job_application_review();

drop trigger if exists job_applications_increment_job_count on public.job_applications;
create trigger job_applications_increment_job_count
after insert on public.job_applications
for each row execute function private.increment_job_applicant_count();

create table if not exists private.job_application_rate_limits (
  ip_hash text primary key,
  window_started_at timestamptz not null default now(),
  submission_count integer not null default 0
    check (submission_count >= 0)
);
revoke all on private.job_application_rate_limits from public, anon, authenticated;

create or replace function public.consume_job_application_rate_limit(p_ip_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_count integer;
  v_started_at timestamptz;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid rate-limit key.' using errcode = '22023';
  end if;

  insert into private.job_application_rate_limits (ip_hash, window_started_at, submission_count)
  values (p_ip_hash, now(), 1)
  on conflict (ip_hash) do update
    set window_started_at = case
          when private.job_application_rate_limits.window_started_at <= now() - interval '1 hour'
          then now()
          else private.job_application_rate_limits.window_started_at
        end,
        submission_count = case
          when private.job_application_rate_limits.window_started_at <= now() - interval '1 hour'
          then 1
          else private.job_application_rate_limits.submission_count + 1
        end
  returning submission_count, window_started_at
    into v_count, v_started_at;

  return jsonb_build_object(
    'allowed', v_count <= 3,
    'remaining', greatest(0, 3 - v_count),
    'retry_after_seconds', greatest(1, ceil(extract(epoch from (v_started_at + interval '1 hour' - now())))::integer)
  );
end;
$function$;

revoke all on function public.consume_job_application_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_job_application_rate_limit(text) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'job-application-cvs',
  'job-application-cvs',
  false,
  5242880,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]::text[]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "HR can read application CV files" on storage.objects;
create policy "HR can read application CV files"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'job-application-cvs'
  and case
    when name ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/'
    then exists (
      select 1
      from public.job_applications application
      join public.jobs j on j.id = application.job_id
      join public.user_profiles actor on actor.id = (select auth.uid())
      where application.id = split_part(storage.objects.name, '/', 1)::uuid
        and actor.is_active = true
        and (
          actor.role_code = 'super_admin'
          or (
            actor.role_code in ('company_admin','hr_manager','recruiter')
            and (actor.company_id is null or actor.company_id = j.company_id)
          )
        )
    )
    else false
  end
);

comment on table public.job_applications is
  'Anonymous public job applications. Applicants do not need portal accounts; applicant data and CVs are only visible to authorised recruitment staff.';
notify pgrst, 'reload schema';
