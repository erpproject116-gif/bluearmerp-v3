begin;
set local lock_timeout = '5s';
drop table if exists public.copilot_voice_usage;
commit;
