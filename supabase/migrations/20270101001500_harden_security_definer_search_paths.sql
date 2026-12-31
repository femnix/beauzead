-- Security-definer routines use an empty search_path and schema-qualified relations.
ALTER FUNCTION private.get_employee_salary_estimate(uuid) SET search_path = '';
ALTER FUNCTION private.get_my_salary_estimate() SET search_path = '';
ALTER FUNCTION private.get_my_team_salary_estimates() SET search_path = '';
ALTER FUNCTION private.mark_my_attendance_start() SET search_path = '';
ALTER FUNCTION private.mark_my_attendance_end() SET search_path = '';
