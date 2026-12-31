create or replace function public.mark_my_attendance_start() returns public.attendance_records language sql security invoker set search_path=public,private as $$ select private.mark_my_attendance_start(); $$;
create or replace function public.mark_my_attendance_end() returns public.attendance_records language sql security invoker set search_path=public,private as $$ select private.mark_my_attendance_end(); $$;
revoke all on function public.mark_my_attendance_start() from public,anon;
revoke all on function public.mark_my_attendance_end() from public,anon;
grant execute on function public.mark_my_attendance_start() to authenticated;
grant execute on function public.mark_my_attendance_end() to authenticated;
revoke insert,update,delete on public.attendance_records from anon,authenticated;
revoke delete on public.leave_requests from anon,authenticated;
create or replace function private.prevent_overlapping_leave_requests() returns trigger language plpgsql set search_path=public,private as $$
begin
 if new.status in ('pending','approved') and exists(select 1 from public.leave_requests existing where existing.employee_id=new.employee_id and existing.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid) and existing.status in ('pending','approved') and daterange(existing.start_date,existing.end_date,'[]') && daterange(new.start_date,new.end_date,'[]')) then
  raise exception 'This leave period overlaps another pending or approved request.';
 end if;
 return new;
end; $$;
create trigger leave_requests_prevent_overlap before insert or update of employee_id,start_date,end_date,status on public.leave_requests for each row execute function private.prevent_overlapping_leave_requests();
