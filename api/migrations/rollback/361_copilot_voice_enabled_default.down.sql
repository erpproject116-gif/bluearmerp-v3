begin;
set local lock_timeout = '5s';

alter table public.copilot_settings
  alter column voice_enabled set default false;

-- Do not force-disable existing rows on rollback; only restore the column default.

commit;
