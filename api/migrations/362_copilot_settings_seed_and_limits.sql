-- Baiko gap-fixes Step 1: seed copilot_settings per tenant; default voice/token/peso limits.
-- Blank/NULL must never mean unlimited (D5).
begin;
set local lock_timeout = '5s';

alter table public.copilot_settings
  add column if not exists user_daily_token_budget bigint,
  add column if not exists monthly_peso_budget numeric(12, 2);

-- D5 provisional defaults when NULL (application also treats NULL as these defaults).
comment on column public.copilot_settings.daily_voice_seconds_budget is
  'Company voice seconds per Manila day; NULL → app default 1800';
comment on column public.copilot_settings.user_daily_voice_seconds_budget is
  'Per-user voice seconds per Manila day; NULL → app default 300';
comment on column public.copilot_settings.daily_token_budget is
  'Company tokens per Manila day; NULL → app default 500000';
comment on column public.copilot_settings.user_daily_token_budget is
  'Per-user tokens per Manila day; NULL → app default 100000';
comment on column public.copilot_settings.monthly_peso_budget is
  'Company Baiko AI peso budget per Manila calendar month; NULL → app default 500';

insert into public.copilot_settings (
  tenant_id, enabled, masking_level, retention_days,
  voice_enabled, legacy_body_approve_enabled,
  daily_voice_seconds_budget, user_daily_voice_seconds_budget,
  daily_token_budget, user_daily_token_budget, monthly_peso_budget
)
select
  t.id, true, 'contacts', 180,
  true, true,
  1800, 300,
  500000, 100000, 500.00
from public.tenants t
on conflict (tenant_id) do update set
  daily_voice_seconds_budget = coalesce(public.copilot_settings.daily_voice_seconds_budget, excluded.daily_voice_seconds_budget),
  user_daily_voice_seconds_budget = coalesce(public.copilot_settings.user_daily_voice_seconds_budget, excluded.user_daily_voice_seconds_budget),
  daily_token_budget = coalesce(public.copilot_settings.daily_token_budget, excluded.daily_token_budget),
  user_daily_token_budget = coalesce(public.copilot_settings.user_daily_token_budget, excluded.user_daily_token_budget),
  monthly_peso_budget = coalesce(public.copilot_settings.monthly_peso_budget, excluded.monthly_peso_budget),
  updated_at = now();

create table if not exists public.copilot_usage_user_daily (
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  user_id bigint not null references public.users(id) on delete cascade,
  usage_date date not null,
  prompt_tokens bigint not null default 0,
  completion_tokens bigint not null default 0,
  total_tokens bigint not null default 0,
  call_count int not null default 0,
  est_cost_php numeric(12, 4) not null default 0,
  primary key (tenant_id, user_id, usage_date)
);

create index if not exists idx_copilot_usage_user_daily_tenant_day
  on public.copilot_usage_user_daily (tenant_id, usage_date);

alter table public.copilot_usage_daily
  add column if not exists est_cost_php numeric(12, 4) not null default 0;

commit;
