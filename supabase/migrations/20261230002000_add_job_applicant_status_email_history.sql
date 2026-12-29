alter table public.job_applications
  add column if not exists status_email_status text not null default 'not_sent'
    check (status_email_status in ('not_sent','sent','failed')),
  add column if not exists status_email_for text,
  add column if not exists status_email_sent_at timestamptz,
  add column if not exists status_email_last_error text,
  add column if not exists status_email_resend_id text;

create table if not exists public.job_application_email_logs (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.job_applications(id) on delete cascade,
  recipient_email text not null,
  status_value text not null check (status_value in ('submitted','reviewing','shortlisted','rejected','hired')),
  result text not null default 'pending' check (result in ('pending','sent','failed')),
  provider text not null default 'resend',
  provider_message_id text,
  error_message text,
  sent_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists job_application_email_logs_application_created_idx
  on public.job_application_email_logs(application_id, created_at desc);

alter table public.job_application_email_logs enable row level security;
revoke all on public.job_application_email_logs from anon;
revoke all on public.job_application_email_logs from authenticated;
grant select on public.job_application_email_logs to authenticated;
grant all on public.job_application_email_logs to service_role;

drop policy if exists "HR can view application email history in their company" on public.job_application_email_logs;
create policy "HR can view application email history in their company"
on public.job_application_email_logs
for select
to authenticated
using (
  exists (
    select 1
    from public.job_applications application
    join public.jobs j on j.id = application.job_id
    join public.user_profiles actor on actor.id = (select auth.uid())
    where application.id = job_application_email_logs.application_id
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

comment on table public.job_application_email_logs is
  'Audit trail of Resend status-update emails sent to anonymous job applicants.';
notify pgrst, 'reload schema';
