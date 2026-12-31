alter table public.branches
  add column if not exists state text,
  add column if not exists pincode text;

comment on column public.branches.state is 'State, province, or region for the branch address.';
comment on column public.branches.pincode is 'Postal or ZIP code for the branch address.';
