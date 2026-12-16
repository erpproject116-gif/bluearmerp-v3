-- Cost columns + in-app 80% alert log (D6).
begin;
set local lock_timeout = '5s';

alter table public.copilot_runs
  add column if not exists est_cost_php numeric(12, 4) not null default 0,
  add column if not exists est_cost_usd numeric(12, 6) not null default 0;

alter table public.copilot_voice_usage
  add column if not exists est_cost_php numeric(12, 4) not null default 0;

create table if not exists public.copilot_budget_alerts (
  id bigserial primary key,
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  kind varchar(40) not null,
  period_key varchar(20) not null,
  created_at timestamptz not null default now(),
  unique (tenant_id, kind, period_key)
);

commit;
