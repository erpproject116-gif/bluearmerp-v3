-- Manual rollback only.
begin;
set local lock_timeout = '5s';
drop table if exists public.copilot_rate_windows;
commit;
