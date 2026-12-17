begin;
set local lock_timeout = '5s';

drop table if exists public.copilot_privacy_acks;
drop table if exists public.help_feedback_votes_dedupe;
drop table if exists public.copilot_eval_runs;
drop table if exists public.copilot_prompt_versions;
drop table if exists public.copilot_glossary;
drop table if exists public.copilot_memory_items;
drop table if exists public.copilot_feedback;

commit;
