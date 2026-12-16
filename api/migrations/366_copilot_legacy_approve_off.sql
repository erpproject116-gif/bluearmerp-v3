-- Turn off browser-built approve by default after Step 2 safety (D9).
begin;
set local lock_timeout = '5s';

alter table public.copilot_settings
  alter column legacy_body_approve_enabled set default false;

update public.copilot_settings
set legacy_body_approve_enabled = false, updated_at = now()
where legacy_body_approve_enabled is distinct from false;

commit;
