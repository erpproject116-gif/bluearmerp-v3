-- Scope idempotency keys to a single draft (tenant-wide unique was too broad).
begin;
set local lock_timeout = '5s';

alter table public.copilot_action_drafts
  drop constraint if exists copilot_action_drafts_tenant_id_idempotency_key_key;

alter table public.copilot_action_drafts
  drop constraint if exists copilot_action_drafts_tenant_id_idempotency_key_unique;

-- Partial unique: same key may appear on different drafts; still one approved key per draft.
create unique index if not exists uq_copilot_drafts_id_idempotency
  on public.copilot_action_drafts (id, idempotency_key)
  where idempotency_key is not null;

commit;
