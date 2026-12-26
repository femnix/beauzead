create or replace function private.consume_login_limit(p_key_hash text, p_max_attempts integer default 10, p_window_minutes integer default 15)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_attempts integer;
begin
  insert into public.login_rate_limits(key_hash, window_started_at, attempts, updated_at)
  values (p_key_hash, pg_catalog.now(), 1, pg_catalog.now())
  on conflict (key_hash) do update
  set attempts = case
        when public.login_rate_limits.window_started_at < pg_catalog.now() - pg_catalog.make_interval(mins => p_window_minutes)
          then 1
        else public.login_rate_limits.attempts + 1
      end,
      window_started_at = case
        when public.login_rate_limits.window_started_at < pg_catalog.now() - pg_catalog.make_interval(mins => p_window_minutes)
          then pg_catalog.now()
        else public.login_rate_limits.window_started_at
      end,
      updated_at = pg_catalog.now()
  returning attempts into current_attempts;
  return current_attempts <= p_max_attempts;
end;
$$;
