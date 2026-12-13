-- Manual rollback only. The migrate runner globs api/migrations/*.sql and does not enter this folder.
-- Dropping the column forgets saved choices; default ON returns after re-applying 355.
alter table public.users drop column if exists simple_reports_enabled;
