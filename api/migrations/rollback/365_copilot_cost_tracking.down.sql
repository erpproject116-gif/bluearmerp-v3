begin;
set local lock_timeout = '5s';
drop table if exists public.copilot_budget_alerts;
alter table public.copilot_voice_usage drop column if exists est_cost_php;
alter table public.copilot_runs drop column if exists est_cost_php, drop column if exists est_cost_usd;
commit;
