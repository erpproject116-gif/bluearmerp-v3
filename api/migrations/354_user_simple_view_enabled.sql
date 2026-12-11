-- Per-user "Enable Simple view" master switch. Default OFF for every existing and new user.
-- Adding a boolean with a constant default is metadata-only on Postgres 15, but ALTER TABLE
-- still takes a short ACCESS EXCLUSIVE lock. Fail fast instead of blocking traffic.
set local lock_timeout = '5s';

alter table public.users
  add column if not exists simple_view_enabled boolean not null default false;

comment on column public.users.simple_view_enabled is
  'Master switch: user opted in to Simple view. Default false = Full view (the screens as they are today).';
