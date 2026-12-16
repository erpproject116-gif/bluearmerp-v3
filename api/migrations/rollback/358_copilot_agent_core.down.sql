-- Manual rollback for 358_copilot_agent_core.sql
begin;
set local lock_timeout = '5s';

alter table public.copilot_sessions
  drop column if exists summary_upto_message_id,
  drop column if exists summary;

alter table public.copilot_action_audits
  drop column if exists user_agent,
  drop column if exists client_ip,
  drop column if exists prompt_version,
  drop column if exists model,
  drop column if exists reason,
  drop column if exists outcome,
  drop column if exists draft_id;

drop table if exists public.copilot_action_drafts;
drop table if exists public.copilot_run_steps;
drop table if exists public.copilot_runs;
drop table if exists public.copilot_settings;

commit;
