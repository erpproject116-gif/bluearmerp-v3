-- Baiko agent v2 Phase 0: settings, runs, stored drafts, audit columns, session summary.
begin;
set local lock_timeout = '5s';

create table if not exists public.copilot_settings (
  tenant_id bigint primary key references public.tenants(id) on delete cascade,
  enabled boolean not null default true,
  allowed_role_codes text[] not null default '{}',
  masking_level varchar(20) not null default 'contacts'
    check (masking_level in ('off', 'contacts', 'names')),
  retention_days int not null default 180
    check (retention_days between 30 and 730),
  daily_token_budget bigint,
  openai_compat_enabled boolean not null default false,
  proactive_briefing_enabled boolean not null default false,
  voice_enabled boolean not null default false,
  daily_voice_seconds_budget int,
  user_daily_voice_seconds_budget int,
  legacy_body_approve_enabled boolean not null default true,
  updated_by_user_id bigint references public.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.copilot_runs (
  id bigserial primary key,
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  user_id bigint references public.users(id) on delete set null,
  session_id bigint references public.copilot_sessions(id) on delete set null,
  mode varchar(20) not null,
  status varchar(20) not null,
  prompt_version varchar(40),
  glossary_version varchar(40),
  registry_version varchar(40),
  model varchar(80),
  steps int not null default 0,
  prompt_tokens int not null default 0,
  completion_tokens int not null default 0,
  latency_ms int,
  first_event_ms int,
  masking_level varchar(20),
  created_at timestamptz not null default now()
);
create index if not exists idx_copilot_runs_tenant_time
  on public.copilot_runs (tenant_id, created_at desc);

create table if not exists public.copilot_run_steps (
  id bigserial primary key,
  run_id bigint not null references public.copilot_runs(id) on delete cascade,
  tenant_id bigint not null,
  seq int not null,
  kind varchar(20) not null,
  tool_name varchar(80),
  args_masked jsonb,
  ok boolean,
  denied boolean,
  error text,
  rows int,
  latency_ms int,
  created_at timestamptz not null default now()
);
create index if not exists idx_copilot_run_steps_run
  on public.copilot_run_steps (run_id, seq);

create table if not exists public.copilot_action_drafts (
  id uuid primary key default gen_random_uuid(),
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  user_id bigint not null references public.users(id) on delete cascade,
  session_id bigint references public.copilot_sessions(id) on delete set null,
  run_id bigint references public.copilot_runs(id) on delete set null,
  draft_type varchar(80) not null,
  payload jsonb not null,
  summary text not null,
  reason text not null default '',
  evidence jsonb not null default '[]'::jsonb,
  required_permission varchar(120),
  status varchar(20) not null default 'pending'
    check (status in ('pending', 'approved', 'denied', 'expired', 'failed')),
  idempotency_key varchar(80),
  result jsonb,
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  unique (tenant_id, idempotency_key)
);
create index if not exists idx_copilot_drafts_user
  on public.copilot_action_drafts (tenant_id, user_id, status, created_at desc);

alter table public.copilot_action_audits
  add column if not exists draft_id uuid,
  add column if not exists outcome varchar(30),
  add column if not exists reason text,
  add column if not exists model varchar(80),
  add column if not exists prompt_version varchar(40),
  add column if not exists client_ip inet,
  add column if not exists user_agent text;

alter table public.copilot_sessions
  add column if not exists summary text not null default '',
  add column if not exists summary_upto_message_id bigint;

commit;
