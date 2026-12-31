-- Direct anonymous reads from jobs must match the public careers view's active-company filter.
DROP POLICY IF EXISTS public_careers_published_jobs_read ON public.jobs;
CREATE POLICY public_careers_published_jobs_read
  ON public.jobs FOR SELECT TO anon
  USING (
    status = 'open'
    AND published_at IS NOT NULL
    AND (application_deadline IS NULL OR application_deadline >= CURRENT_DATE)
    AND EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = jobs.company_id AND c.status = 'active'
    )
  );
