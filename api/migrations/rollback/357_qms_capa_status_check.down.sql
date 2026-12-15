-- Manual rollback only. The migrate runner globs api/migrations/*.sql and does not enter this folder.
alter table public.qms_capa_records drop constraint if exists qms_capa_records_status_check;
