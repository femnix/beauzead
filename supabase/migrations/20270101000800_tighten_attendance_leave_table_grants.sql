revoke all on table public.attendance_records, public.leave_requests from anon, authenticated;
grant select on table public.attendance_records to authenticated;
grant select, insert, update on table public.leave_requests to authenticated;