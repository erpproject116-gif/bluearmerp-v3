-- Voice messages on by default (Baiko composer mic on desktop / PWA / phone).
begin;
set local lock_timeout = '5s';

alter table public.copilot_settings
  alter column voice_enabled set default true;

update public.copilot_settings
set voice_enabled = true,
    updated_at = now()
where voice_enabled is distinct from true;

commit;
