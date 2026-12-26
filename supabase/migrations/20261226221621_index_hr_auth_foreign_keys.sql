create index if not exists admin_bootstrap_state_admin_user_idx
  on public.admin_bootstrap_state(admin_auth_user_id);
create index if not exists audit_events_actor_idx
  on public.audit_events(actor_id);
create index if not exists departments_head_profile_idx
  on public.departments(head_profile_id);
create index if not exists user_profiles_branch_idx
  on public.user_profiles(branch_id);
create index if not exists user_profiles_department_idx
  on public.user_profiles(department_id);
