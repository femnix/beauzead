create table if not exists public.employee_work_tasks (
 id uuid primary key default gen_random_uuid(),
 employee_id uuid not null references public.employees(id) on delete cascade,
 attendance_record_id uuid not null references public.attendance_records(id) on delete cascade,
 title text not null check (char_length(btrim(title)) between 3 and 160),
 description text,
 status text not null default 'in_progress' check (status in ('in_progress','completed')),
 created_at timestamptz not null default now(),
 completed_at timestamptz,
 constraint employee_work_tasks_description_length check (description is null or char_length(description) <= 2000)
);
create index if not exists employee_work_tasks_employee_created_idx on public.employee_work_tasks(employee_id,created_at desc);
create index if not exists employee_work_tasks_attendance_idx on public.employee_work_tasks(attendance_record_id);
alter table public.employee_work_tasks enable row level security;
revoke all on public.employee_work_tasks from anon, public;
grant select,insert,update on public.employee_work_tasks to authenticated;
drop policy if exists employee_work_tasks_read_own on public.employee_work_tasks;
create policy employee_work_tasks_read_own on public.employee_work_tasks for select to authenticated using (
 exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active=true and p.role_code='employee' and p.must_change_password=false and p.employee_id=employee_work_tasks.employee_id)
);
drop policy if exists employee_work_tasks_insert_during_open_attendance on public.employee_work_tasks;
create policy employee_work_tasks_insert_during_open_attendance on public.employee_work_tasks for insert to authenticated with check (
 status='in_progress' and completed_at is null
 and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active=true and p.role_code='employee' and p.must_change_password=false and p.employee_id=employee_work_tasks.employee_id)
 and exists(select 1 from public.attendance_records a where a.id=employee_work_tasks.attendance_record_id and a.employee_id=employee_work_tasks.employee_id and a.clock_out_at is null)
);
drop policy if exists employee_work_tasks_update_own on public.employee_work_tasks;
create policy employee_work_tasks_update_own on public.employee_work_tasks for update to authenticated using (
 exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active=true and p.role_code='employee' and p.must_change_password=false and p.employee_id=employee_work_tasks.employee_id)
) with check (
 status in ('in_progress','completed')
 and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active=true and p.role_code='employee' and p.must_change_password=false and p.employee_id=employee_work_tasks.employee_id)
);
