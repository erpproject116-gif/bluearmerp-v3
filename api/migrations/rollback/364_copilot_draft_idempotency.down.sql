-- Manual rollback only. Restores company-wide unique (previous behavior).
begin;
set local lock_timeout = '5s';
drop index if exists public.uq_copilot_drafts_id_idempotency;
alter table public.copilot_action_drafts
  add constraint copilot_action_drafts_tenant_id_idempotency_key_key unique (tenant_id, idempotency_key);
commit;
