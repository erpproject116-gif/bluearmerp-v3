-- Demo sample-data seed progress for /auth/me (running | done | failed).
alter table public.tenants
  add column if not exists demo_seed_status text;

comment on column public.tenants.demo_seed_status is
  'Background demodata seed state for demo tenants: running, done, or failed.';