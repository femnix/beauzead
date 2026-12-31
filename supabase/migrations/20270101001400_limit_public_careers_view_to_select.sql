-- The careers view is read-only for browser clients.
REVOKE ALL PRIVILEGES ON TABLE public.public_careers_jobs FROM anon, authenticated;
GRANT SELECT ON TABLE public.public_careers_jobs TO anon, authenticated;
