# Data model and migrations proposal

Latest migrations on `main` @ 880b6731: 354, 355 (+ `api/migrations/rollback/*.down.sql`). Use the **next free numbers at implementation time** (shown as NNN). Every migration: `begin; set local lock_timeout = '5s'; … commit;` and a matching rollback file. All tables carry `tenant_id` and are always queried with it.

## NNN_copilot_agent_core.sql
```sql
create table if not exists public.copilot_settings (
  tenant_id bigint primary key references public.tenants(id) on delete cascade,
  enabled boolean not null default true,
  allowed_role_codes text[] not null default '{}',      -- empty = all roles with copilot.use
  masking_level varchar(20) not null default 'contacts' check (masking_level in ('off','contacts','names')),
  retention_days int not null default 180 check (retention_days between 30 and 730),
  daily_token_budget bigint,                              -- null = env default
  openai_compat_enabled boolean not null default false,
  proactive_briefing_enabled boolean not null default false,
  voice_enabled boolean not null default false,          -- VOICE-PLAN V8
  daily_voice_seconds_budget int,                        -- per company per day; null = env default (VOICE-PLAN V6)
  user_daily_voice_seconds_budget int,                   -- per user per day; null = env default
  updated_by_user_id bigint references public.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.copilot_runs (
  id bigserial primary key,
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  user_id bigint references public.users(id) on delete set null,
  session_id bigint references public.copilot_sessions(id) on delete set null,
  mode varchar(20) not null,                 -- agent | keyword | docs
  status varchar(20) not null,               -- ok | partial | failed | refused | budget
  prompt_version varchar(40), glossary_version varchar(40), registry_version varchar(40),
  model varchar(80),
  steps int not null default 0,
  prompt_tokens int not null default 0, completion_tokens int not null default 0,
  latency_ms int, first_event_ms int,
  masking_level varchar(20),
  created_at timestamptz not null default now()
);
create index if not exists idx_copilot_runs_tenant_time on public.copilot_runs (tenant_id, created_at desc);

create table if not exists public.copilot_run_steps (
  id bigserial primary key,
  run_id bigint not null references public.copilot_runs(id) on delete cascade,
  tenant_id bigint not null,
  seq int not null,
  kind varchar(20) not null,                 -- tool | clarify | answer | error
  tool_name varchar(80),
  args_masked jsonb,                         -- masked args only
  ok boolean, denied boolean, error text,
  rows int, latency_ms int,
  created_at timestamptz not null default now()
);

create table if not exists public.copilot_action_drafts (
  id uuid primary key default gen_random_uuid(),
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  user_id bigint not null references public.users(id) on delete cascade,
  session_id bigint references public.copilot_sessions(id) on delete set null,
  run_id bigint references public.copilot_runs(id) on delete set null,
  draft_type varchar(80) not null,
  payload jsonb not null,                    -- sanitized, server-built
  summary text not null,
  reason text not null,                      -- plain words "why"
  evidence jsonb not null default '[]',      -- [{label, href, record_type, record_id}]
  required_permission varchar(120),
  status varchar(20) not null default 'pending' check (status in ('pending','approved','denied','expired','failed')),
  idempotency_key varchar(80),
  result jsonb,
  expires_at timestamptz not null default now() + interval '30 minutes',
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  unique (tenant_id, idempotency_key)
);
create index if not exists idx_copilot_drafts_user on public.copilot_action_drafts (tenant_id, user_id, status, created_at desc);

alter table public.copilot_action_audits
  add column if not exists draft_id uuid,
  add column if not exists outcome varchar(30),   -- approved | denied_by_user | failed | expired
  add column if not exists reason text,
  add column if not exists model varchar(80),
  add column if not exists prompt_version varchar(40),
  add column if not exists client_ip inet,
  add column if not exists user_agent text;

alter table public.copilot_sessions
  add column if not exists summary text not null default '',
  add column if not exists summary_upto_message_id bigint;
```
Note: `copilot_action_audits.decision` has a check (approved/denied); keep it and use `outcome` for detail to stay additive.

## NNN_copilot_learning.sql
```sql
create table if not exists public.copilot_feedback (
  id bigserial primary key,
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  user_id bigint references public.users(id) on delete set null,
  run_id bigint references public.copilot_runs(id) on delete set null,
  draft_id uuid,
  vote varchar(10) not null check (vote in ('up','down')),
  reason_code varchar(40),
  correction text,
  review_status varchar(20) not null default 'new' check (review_status in ('new','reviewed','actioned','ignored')),
  created_at timestamptz not null default now(),
  unique (tenant_id, user_id, run_id)
);

create table if not exists public.copilot_memory_items (
  id bigserial primary key,
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  user_id bigint references public.users(id) on delete cascade,   -- null = company-wide
  text varchar(300) not null,
  source_run_id bigint,
  created_by_user_id bigint references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.copilot_glossary (
  id bigserial primary key,
  tenant_id bigint references public.tenants(id) on delete cascade,  -- null = global
  term varchar(80) not null, meaning varchar(200) not null, lang varchar(10) not null default 'tl',
  version varchar(40) not null, status varchar(20) not null default 'draft',
  created_at timestamptz not null default now()
);

create table if not exists public.copilot_prompt_versions (
  id bigserial primary key,
  name varchar(80) not null, version varchar(40) not null, body text not null,
  status varchar(20) not null default 'draft', created_at timestamptz not null default now(),
  unique (name, version)
);

create table if not exists public.copilot_eval_runs (
  id bigserial primary key, mode varchar(10) not null, release varchar(40),
  total int, passed int, tool_acc numeric(5,2), fact_acc numeric(5,2), safety_acc numeric(5,2),
  created_at timestamptz not null default now()
);

create table if not exists public.help_feedback_votes_dedupe (
  tenant_id bigint not null, user_id bigint not null, article_id varchar(120) not null, query_token varchar(80) not null,
  primary key (tenant_id, user_id, article_id, query_token)
);
```

## Permission
Add `copilot.use` to the permission catalog (read = ask, write = approve drafts) and grant to every existing role that has any module read (follow the pattern in `api/migrations/324_job_preset_roles.sql` / `353_sample_guard_role_grants.sql`). Admin settings use `user_management.users` write (same family as the Help feedback admin).

## Retention
Extend `platform/retention` job: delete `copilot_messages`, `copilot_runs` (cascade steps), expired/decided drafts older than `copilot_settings.retention_days`. Audits kept per finance policy (decision).
