-- Baiko gap-fixes Step 1: shared fixed-window rate limits across API servers.
begin;
set local lock_timeout = '5s';

create table if not exists public.copilot_rate_windows (
  tenant_id bigint not null,
  user_id bigint not null,
  kind varchar(20) not null,
  window_start timestamptz not null,
  hit_count int not null default 0,
  primary key (tenant_id, user_id, kind, window_start)
);

create index if not exists idx_copilot_rate_windows_expiry
  on public.copilot_rate_windows (window_start);

commit;
