-- Manual rollback only. The migrate runner globs api/migrations/*.sql and does not enter this folder.
-- Dropping the column forgets saved choices, so every user is OFF (today's screens).
alter table public.users drop column if exists simple_view_enabled;
