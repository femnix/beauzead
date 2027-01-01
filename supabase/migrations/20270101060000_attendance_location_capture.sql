alter table public.attendance_records add column if not exists check_in_latitude double precision, add column if not exists check_in_longitude double precision, add column if not exists check_in_accuracy_m double precision, add column if not exists check_in_location text, add column if not exists check_out_latitude double precision, add column if not exists check_out_longitude double precision, add column if not exists check_out_accuracy_m double precision, add column if not exists check_out_location text;
create or replace function private.mark_my_attendance_start(p_latitude double precision default null,p_longitude double precision default null,p_accuracy_m double precision default null,p_location text default null) returns public.attendance_records language plpgsql security definer set search_path='' as $$
declare v_employee_id uuid; v_now timestamptz:=clock_timestamp(); v_record public.attendance_records;
begin
 select e.id into v_employee_id from public.user_profiles p join public.employees e on e.id=p.employee_id where p.id=auth.uid() and p.role_code='employee' and p.is_active=true and p.must_change_password=false and e.status='active';
 if v_employee_id is null then raise exception 'Active employee access is required.'; end if;
 if (p_latitude is null) <> (p_longitude is null) or (p_latitude is not null and (p_latitude not between -90 and 90 or p_longitude not between -180 and 180)) then raise exception 'Invalid location coordinates.'; end if;
 insert into public.attendance_records(employee_id,attendance_date,clock_in_at,check_in_latitude,check_in_longitude,check_in_accuracy_m,check_in_location) values(v_employee_id,(v_now at time zone 'UTC')::date,v_now,p_latitude,p_longitude,p_accuracy_m,left(nullif(btrim(p_location),''),160)) on conflict(employee_id,attendance_date) do nothing returning * into v_record;
 if v_record.id is null then raise exception 'Attendance has already been started for this UTC date.'; end if; return v_record;
end;$$;
create or replace function private.mark_my_attendance_end(p_latitude double precision default null,p_longitude double precision default null,p_accuracy_m double precision default null,p_location text default null) returns public.attendance_records language plpgsql security definer set search_path='' as $$
declare v_employee_id uuid; v_record public.attendance_records; v_now timestamptz:=clock_timestamp();
begin
 select e.id into v_employee_id from public.user_profiles p join public.employees e on e.id=p.employee_id where p.id=auth.uid() and p.role_code='employee' and p.is_active=true and p.must_change_password=false and e.status='active';
 if v_employee_id is null then raise exception 'Active employee access is required.'; end if;
 if (p_latitude is null) <> (p_longitude is null) or (p_latitude is not null and (p_latitude not between -90 and 90 or p_longitude not between -180 and 180)) then raise exception 'Invalid location coordinates.'; end if;
 update public.attendance_records set clock_out_at=v_now,updated_at=v_now,check_out_latitude=p_latitude,check_out_longitude=p_longitude,check_out_accuracy_m=p_accuracy_m,check_out_location=left(nullif(btrim(p_location),''),160) where id=(select a.id from public.attendance_records a where a.employee_id=v_employee_id and a.clock_out_at is null order by a.clock_in_at desc limit 1 for update) returning * into v_record;
 if v_record.id is null then raise exception 'There is no open attendance session to end.'; end if; return v_record;
end;$$;
create or replace function public.mark_my_attendance_start(p_latitude double precision default null,p_longitude double precision default null,p_accuracy_m double precision default null,p_location text default null) returns public.attendance_records language sql set search_path='public','private' as $$ select private.mark_my_attendance_start(p_latitude,p_longitude,p_accuracy_m,p_location); $$;
create or replace function public.mark_my_attendance_end(p_latitude double precision default null,p_longitude double precision default null,p_accuracy_m double precision default null,p_location text default null) returns public.attendance_records language sql set search_path='public','private' as $$ select private.mark_my_attendance_end(p_latitude,p_longitude,p_accuracy_m,p_location); $$;
revoke all on function private.mark_my_attendance_start(double precision,double precision,double precision,text) from public,anon;
revoke all on function private.mark_my_attendance_end(double precision,double precision,double precision,text) from public,anon;
grant execute on function public.mark_my_attendance_start(double precision,double precision,double precision,text) to authenticated;
grant execute on function public.mark_my_attendance_end(double precision,double precision,double precision,text) to authenticated;
grant execute on function private.mark_my_attendance_start(double precision,double precision,double precision,text) to authenticated;
grant execute on function private.mark_my_attendance_end(double precision,double precision,double precision,text) to authenticated;
