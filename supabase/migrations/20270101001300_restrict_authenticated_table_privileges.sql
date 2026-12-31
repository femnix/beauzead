-- Least-privilege grants for browser-authenticated users.
-- RLS does not protect TRUNCATE, REFERENCES or TRIGGER privileges.
REVOKE ALL PRIVILEGES ON TABLE public.companies FROM authenticated;
GRANT SELECT (id, name) ON TABLE public.companies TO authenticated;

-- Admin UI is read-only for these resources. Edge Functions use service_role for writes.
-- Do not expose the private document-request token_hash to browser clients.
REVOKE ALL PRIVILEGES ON TABLE public.employee_document_requests FROM authenticated;
GRANT SELECT (application_id, requested_documents, expires_at, email_sent_at, email_last_error)
  ON TABLE public.employee_document_requests TO authenticated;

REVOKE ALL PRIVILEGES ON TABLE public.employee_documents FROM authenticated;
GRANT SELECT (id, application_id, document_type, storage_path, file_name, content_type,
              size_bytes, review_status, review_notes, uploaded_at)
  ON TABLE public.employee_documents TO authenticated;

REVOKE ALL PRIVILEGES ON TABLE public.employee_offers FROM authenticated;
GRANT SELECT (id, application_id, branch_id, department_id, job_title,
              employment_type_code, work_arrangement_code, joining_date,
              compensation_amount, compensation_currency, compensation_frequency,
              probation_months, reporting_to, offer_valid_until, offer_status,
              email_sent_at, email_last_error)
  ON TABLE public.employee_offers TO authenticated;
