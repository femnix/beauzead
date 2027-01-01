revoke insert,update,delete on public.employee_bank_details from authenticated;
grant select on public.employee_bank_details to authenticated;
grant insert (employee_id,company_id,account_holder_name,bank_name,account_number,routing_code,iban,swift_bic,bank_branch,currency_code,employee_submitted_at) on public.employee_bank_details to authenticated;
grant update (account_holder_name,bank_name,account_number,routing_code,iban,swift_bic,bank_branch,currency_code,employee_submitted_at,updated_at) on public.employee_bank_details to authenticated;
revoke insert,update,delete on public.employee_hr_documents from authenticated;
grant select on public.employee_hr_documents to authenticated;
grant insert (employee_id,company_id,document_type,file_name,storage_path,content_type,size_bytes,uploaded_by) on public.employee_hr_documents to authenticated;
revoke insert,update,delete on public.employee_hr_requests from authenticated;
grant select on public.employee_hr_requests to authenticated;
