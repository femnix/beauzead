-- HR holidays, policies, leave rules and secure real-time messenger
create table if not exists public.hr_holidays (
 id uuid primary key default gen_random_uuid(),
 company_id uuid references public.companies(id) on delete cascade,
 branch_id uuid references public.branches(id) on delete cascade,
 title text not null check (length(btrim(title)) between 2 and 120),
 holiday_date date not null,
 day_part text not null default 'full' check (day_part in ('full','first_half','second_half')),
 notes text,
 is_active boolean not null default true,
 created_by uuid not null references public.user_profiles(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check (branch_id is null or company_id is not null)
);
create index if not exists hr_holidays_date_scope_idx on public.hr_holidays(holiday_date,company_id,branch_id) where is_active;

create table if not exists public.hr_policies (
 id uuid primary key default gen_random_uuid(),
 company_id uuid references public.companies(id) on delete cascade,
 category text not null check (length(btrim(category)) between 2 and 60),
 title text not null check (length(btrim(title)) between 3 and 160),
 body text not null check (length(btrim(body)) between 10 and 20000),
 effective_from date,
 effective_until date,
 is_active boolean not null default true,
 created_by uuid not null references public.user_profiles(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check (effective_until is null or effective_from is null or effective_until >= effective_from)
);
create index if not exists hr_policies_active_idx on public.hr_policies(company_id,is_active,effective_from);

create table if not exists public.hr_leave_policy_rules (
 id uuid primary key default gen_random_uuid(),
 company_id uuid references public.companies(id) on delete cascade,
 leave_type_code text not null references public.leave_types(code) on update cascade on delete restrict,
 annual_entitlement numeric(6,2) not null default 0 check (annual_entitlement >= 0),
 is_paid boolean not null default true,
 carry_forward_days numeric(6,2) not null default 0 check (carry_forward_days >= 0),
 max_consecutive_days numeric(6,2) check (max_consecutive_days is null or max_consecutive_days > 0),
 minimum_notice_days integer not null default 0 check (minimum_notice_days >= 0),
 requires_document boolean not null default false,
 is_active boolean not null default true,
 created_by uuid not null references public.user_profiles(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique nulls not distinct (company_id,leave_type_code)
);

create table if not exists public.messenger_conversations (
 id uuid primary key default gen_random_uuid(),
 subject text not null default 'Workplace conversation' check (length(btrim(subject)) between 2 and 160),
 created_by uuid not null references public.user_profiles(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.messenger_participants (
 conversation_id uuid not null references public.messenger_conversations(id) on delete cascade,
 user_id uuid not null references public.user_profiles(id) on delete cascade,
 joined_at timestamptz not null default now(),
 last_read_at timestamptz,
 primary key(conversation_id,user_id)
);
create table if not exists public.messenger_messages (
 id uuid primary key default gen_random_uuid(),
 conversation_id uuid not null references public.messenger_conversations(id) on delete cascade,
 sender_id uuid not null references public.user_profiles(id),
 body text not null check (length(btrim(body)) between 1 and 5000),
 created_at timestamptz not null default now(),
 edited_at timestamptz
);
create index if not exists messenger_messages_room_time_idx on public.messenger_messages(conversation_id,created_at desc);
create index if not exists messenger_participants_user_idx on public.messenger_participants(user_id,conversation_id);

alter table public.hr_holidays enable row level security;
alter table public.hr_policies enable row level security;
alter table public.hr_leave_policy_rules enable row level security;
alter table public.messenger_conversations enable row level security;
alter table public.messenger_participants enable row level security;
alter table public.messenger_messages enable row level security;

create policy hr_holidays_read_scope on public.hr_holidays for select to authenticated using (is_active and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active and (p.role_code in ('super_admin','company_admin','hr_manager') or (p.company_id=hr_holidays.company_id and (hr_holidays.branch_id is null or p.branch_id=hr_holidays.branch_id)))));
create policy hr_holidays_admin_manage on public.hr_holidays for all to authenticated using (exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active and p.role_code in ('super_admin','company_admin','hr_manager') and (p.role_code='super_admin' or p.company_id=hr_holidays.company_id))) with check (exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active and p.role_code in ('super_admin','company_admin','hr_manager') and (p.role_code='super_admin' or p.company_id=hr_holidays.company_id)));
create policy hr_policies_read_scope on public.hr_policies for select to authenticated using (is_active and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active and (p.role_code in ('super_admin','company_admin','hr_manager') or hr_policies.company_id is null or p.company_id=hr_policies.company_id)));
create policy hr_policies_admin_manage on public.hr_policies for all to authenticated using (exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active and p.role_code in ('super_admin','company_admin','hr_manager') and (p.role_code='super_admin' or hr_policies.company_id is null or p.company_id=hr_policies.company_id))) with check (exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active and p.role_code in ('super_admin','company_admin','hr_manager') and (p.role_code='super_admin' or hr_policies.company_id is null or p.company_id=hr_policies.company_id)));
create policy hr_leave_rules_read_scope on public.hr_leave_policy_rules for select to authenticated using (is_active and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active and (p.role_code in ('super_admin','company_admin','hr_manager') or hr_leave_policy_rules.company_id is null or p.company_id=hr_leave_policy_rules.company_id)));
create policy hr_leave_rules_admin_manage on public.hr_leave_policy_rules for all to authenticated using (exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active and p.role_code in ('super_admin','company_admin','hr_manager') and (p.role_code='super_admin' or hr_leave_policy_rules.company_id is null or p.company_id=hr_leave_policy_rules.company_id))) with check (exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active and p.role_code in ('super_admin','company_admin','hr_manager') and (p.role_code='super_admin' or hr_leave_policy_rules.company_id is null or p.company_id=hr_leave_policy_rules.company_id)));

create or replace function private.is_messenger_member(p_conversation_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.messenger_participants mp where mp.conversation_id=p_conversation_id and mp.user_id=(select auth.uid())) $$;
revoke all on function private.is_messenger_member(uuid) from public;
grant execute on function private.is_messenger_member(uuid) to authenticated;
create policy messenger_conversations_read_member on public.messenger_conversations for select to authenticated using (private.is_messenger_member(id));
create policy messenger_conversations_create_admin on public.messenger_conversations for insert to authenticated with check (created_by=(select auth.uid()) and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active and p.role_code in ('super_admin','company_admin','hr_manager')));
create policy messenger_participants_read_member on public.messenger_participants for select to authenticated using (private.is_messenger_member(conversation_id));
create policy messenger_participants_admin_manage on public.messenger_participants for all to authenticated using (exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active and p.role_code in ('super_admin','company_admin','hr_manager'))) with check (exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active and p.role_code in ('super_admin','company_admin','hr_manager')));
create policy messenger_messages_read_member on public.messenger_messages for select to authenticated using (private.is_messenger_member(conversation_id));
create policy messenger_messages_send_member on public.messenger_messages for insert to authenticated with check (sender_id=(select auth.uid()) and private.is_messenger_member(conversation_id));

grant select,insert,update,delete on public.hr_holidays,public.hr_policies,public.hr_leave_policy_rules to authenticated;
grant select,insert,update on public.messenger_participants to authenticated;
grant select,insert on public.messenger_conversations,public.messenger_messages to authenticated;
