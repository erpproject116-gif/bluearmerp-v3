-- Per-user "Enable New Report Pages" switch. Default ON for every existing and new user.
-- Adding a boolean with a constant default is metadata-only on Postgres 15, but ALTER TABLE
-- still takes a short ACCESS EXCLUSIVE lock. Fail fast instead of blocking traffic.
set local lock_timeout = '5s';

alter table public.users
  add column if not exists simple_reports_enabled boolean not null default true;

comment on column public.users.simple_reports_enabled is
  'Independent switch: user opted into new report page layouts. Default true = new report pages. false = classic report layout. Independent of simple_view_enabled.';
