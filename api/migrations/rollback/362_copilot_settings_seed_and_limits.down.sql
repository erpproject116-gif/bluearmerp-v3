-- Manual rollback only.
begin;
set local lock_timeout = '5s';

drop table if exists public.copilot_usage_user_daily;

alter table public.copilot_usage_daily
  drop column if exists est_cost_php;

alter table public.copilot_settings
  drop column if exists user_daily_token_budget,
  drop column if exists monthly_peso_budget;

commit;
