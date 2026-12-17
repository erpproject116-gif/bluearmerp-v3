begin;
set local lock_timeout = '5s';
alter table public.copilot_settings
  alter column legacy_body_approve_enabled set default true;
commit;
