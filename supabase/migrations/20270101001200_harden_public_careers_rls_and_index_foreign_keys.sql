-- Public careers view hardening and foreign-key index coverage.
ALTER VIEW public.public_careers_jobs SET (security_invoker = true);

REVOKE ALL ON TABLE public.companies FROM anon;
GRANT SELECT (id, name, status) ON TABLE public.companies TO anon;
GRANT SELECT (
  id, title, description, requirements, location, employment_type,
  workplace_type, openings, salary_min, salary_max, currency_code,
  application_deadline, published_at, company_id, department_id,
  job_category_code, status
) ON TABLE public.jobs TO anon;
GRANT SELECT (id, name, company_id) ON TABLE public.departments TO anon;
GRANT SELECT (code, label) ON TABLE public.employment_types TO anon;
GRANT SELECT (code, label) ON TABLE public.work_arrangements TO anon;
GRANT SELECT (code, symbol) ON TABLE public.currencies TO anon;
GRANT SELECT (code, name) ON TABLE public.job_categories TO anon;

DROP POLICY IF EXISTS public_careers_active_company_read ON public.companies;
CREATE POLICY public_careers_active_company_read ON public.companies
  FOR SELECT TO anon USING (status = 'active');

DROP POLICY IF EXISTS public_careers_published_jobs_read ON public.jobs;
CREATE POLICY public_careers_published_jobs_read ON public.jobs
  FOR SELECT TO anon USING (
    status = 'open' AND published_at IS NOT NULL
    AND (application_deadline IS NULL OR application_deadline >= CURRENT_DATE)
  );

DROP POLICY IF EXISTS public_careers_active_departments_read ON public.departments;
CREATE POLICY public_careers_active_departments_read ON public.departments
  FOR SELECT TO anon USING (
    EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = departments.company_id AND c.status = 'active'
    )
  );

DROP POLICY IF EXISTS public_careers_active_employment_types_read ON public.employment_types;
CREATE POLICY public_careers_active_employment_types_read ON public.employment_types
  FOR SELECT TO anon USING (is_active = true);

DROP POLICY IF EXISTS public_careers_active_work_arrangements_read ON public.work_arrangements;
CREATE POLICY public_careers_active_work_arrangements_read ON public.work_arrangements
  FOR SELECT TO anon USING (is_active = true);

DROP POLICY IF EXISTS public_careers_active_currencies_read ON public.currencies;
CREATE POLICY public_careers_active_currencies_read ON public.currencies
  FOR SELECT TO anon USING (is_active = true);

DROP POLICY IF EXISTS public_careers_active_categories_read ON public.job_categories;
CREATE POLICY public_careers_active_categories_read ON public.job_categories
  FOR SELECT TO anon USING (is_active = true);

-- Internal tables remain inaccessible to browser roles; service_role retains backend access.
DROP POLICY IF EXISTS deny_client_access ON public.admin_bootstrap_state;
CREATE POLICY deny_client_access ON public.admin_bootstrap_state
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS deny_client_access ON public.audit_events;
CREATE POLICY deny_client_access ON public.audit_events
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS deny_client_access ON public.branch_id_configuration;
CREATE POLICY deny_client_access ON public.branch_id_configuration
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS deny_client_access ON public.employee_id_configuration;
CREATE POLICY deny_client_access ON public.employee_id_configuration
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS deny_client_access ON public.login_rate_limits;
CREATE POLICY deny_client_access ON public.login_rate_limits
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE INDEX IF NOT EXISTS branches_country_iso2_fk_idx ON public.branches (country_iso2);
CREATE INDEX IF NOT EXISTS departments_created_by_fk_idx ON public.departments (created_by);
CREATE INDEX IF NOT EXISTS employee_document_requests_company_id_fk_idx ON public.employee_document_requests (company_id);
CREATE INDEX IF NOT EXISTS employee_document_requests_created_by_fk_idx ON public.employee_document_requests (created_by);
CREATE INDEX IF NOT EXISTS employee_documents_request_id_fk_idx ON public.employee_documents (request_id);
CREATE INDEX IF NOT EXISTS employee_documents_reviewed_by_fk_idx ON public.employee_documents (reviewed_by);
CREATE INDEX IF NOT EXISTS employee_offers_branch_id_fk_idx ON public.employee_offers (branch_id);
CREATE INDEX IF NOT EXISTS employee_offers_compensation_currency_fk_idx ON public.employee_offers (compensation_currency);
CREATE INDEX IF NOT EXISTS employee_offers_created_by_fk_idx ON public.employee_offers (created_by);
CREATE INDEX IF NOT EXISTS employee_offers_department_id_fk_idx ON public.employee_offers (department_id);
CREATE INDEX IF NOT EXISTS employee_offers_employment_type_code_fk_idx ON public.employee_offers (employment_type_code);
CREATE INDEX IF NOT EXISTS employee_offers_work_arrangement_code_fk_idx ON public.employee_offers (work_arrangement_code);
CREATE INDEX IF NOT EXISTS employees_country_iso2_fk_idx ON public.employees (country_iso2);
CREATE INDEX IF NOT EXISTS employees_created_by_fk_idx ON public.employees (created_by);
CREATE INDEX IF NOT EXISTS employees_education_level_code_fk_idx ON public.employees (education_level_code);
CREATE INDEX IF NOT EXISTS employees_employee_type_code_fk_idx ON public.employees (employee_type_code);
CREATE INDEX IF NOT EXISTS employees_marital_status_code_fk_idx ON public.employees (marital_status_code);
CREATE INDEX IF NOT EXISTS employees_work_shift_code_fk_idx ON public.employees (work_shift_code);
CREATE INDEX IF NOT EXISTS job_application_email_logs_sent_by_fk_idx ON public.job_application_email_logs (sent_by);
CREATE INDEX IF NOT EXISTS job_applications_employee_id_fk_idx ON public.job_applications (employee_id);
CREATE INDEX IF NOT EXISTS job_applications_reviewed_by_fk_idx ON public.job_applications (reviewed_by);
CREATE INDEX IF NOT EXISTS jobs_created_by_fk_idx ON public.jobs (created_by);
CREATE INDEX IF NOT EXISTS jobs_currency_code_fk_idx ON public.jobs (currency_code);
CREATE INDEX IF NOT EXISTS jobs_employment_type_fk_idx ON public.jobs (employment_type);
CREATE INDEX IF NOT EXISTS jobs_job_category_code_fk_idx ON public.jobs (job_category_code);
CREATE INDEX IF NOT EXISTS jobs_workplace_type_fk_idx ON public.jobs (workplace_type);
CREATE INDEX IF NOT EXISTS leave_requests_leave_type_code_fk_idx ON public.leave_requests (leave_type_code);
CREATE INDEX IF NOT EXISTS leave_requests_reviewer_id_fk_idx ON public.leave_requests (reviewer_id);
