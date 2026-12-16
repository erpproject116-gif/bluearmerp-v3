-- Baiko voice message usage (seconds per clip for budgets / admin).
begin;
set local lock_timeout = '5s';

create table if not exists public.copilot_voice_usage (
  id bigserial primary key,
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  user_id bigint not null references public.users(id) on delete cascade,
  seconds int not null check (seconds >= 0),
  model varchar(80),
  created_at timestamptz not null default now()
);

create index if not exists idx_copilot_voice_usage_tenant_day
  on public.copilot_voice_usage (tenant_id, created_at desc);

create index if not exists idx_copilot_voice_usage_user_day
  on public.copilot_voice_usage (tenant_id, user_id, created_at desc);

commit;
