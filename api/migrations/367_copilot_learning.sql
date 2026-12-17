-- Baiko self-learning tables (P2): feedback, memory items, glossary/prompt versions, eval runs, vote dedupe.
begin;
set local lock_timeout = '5s';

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
create index if not exists idx_copilot_feedback_tenant_status
  on public.copilot_feedback (tenant_id, review_status, created_at desc);

create table if not exists public.copilot_memory_items (
  id bigserial primary key,
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  user_id bigint references public.users(id) on delete cascade,
  text varchar(300) not null,
  source_run_id bigint,
  created_by_user_id bigint references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_copilot_memory_items_user
  on public.copilot_memory_items (tenant_id, user_id, created_at desc);

create table if not exists public.copilot_glossary (
  id bigserial primary key,
  tenant_id bigint references public.tenants(id) on delete cascade,
  term varchar(80) not null,
  meaning varchar(200) not null,
  lang varchar(10) not null default 'tl',
  version varchar(40) not null,
  status varchar(20) not null default 'draft' check (status in ('draft','active','retired')),
  created_at timestamptz not null default now()
);
create index if not exists idx_copilot_glossary_tenant_status
  on public.copilot_glossary (tenant_id, status, term);

create table if not exists public.copilot_prompt_versions (
  id bigserial primary key,
  name varchar(80) not null,
  version varchar(40) not null,
  body text not null,
  status varchar(20) not null default 'draft' check (status in ('draft','active','retired')),
  created_at timestamptz not null default now(),
  unique (name, version)
);

create table if not exists public.copilot_eval_runs (
  id bigserial primary key,
  mode varchar(10) not null,
  release varchar(40),
  total int,
  passed int,
  tool_acc numeric(5,2),
  fact_acc numeric(5,2),
  safety_acc numeric(5,2),
  token_budget int,
  tokens_used int,
  created_at timestamptz not null default now()
);

create table if not exists public.help_feedback_votes_dedupe (
  tenant_id bigint not null,
  user_id bigint not null,
  article_id varchar(120) not null,
  query_token varchar(80) not null,
  primary key (tenant_id, user_id, article_id, query_token)
);

create table if not exists public.copilot_privacy_acks (
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  user_id bigint not null references public.users(id) on delete cascade,
  acked_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

commit;
