-- Manual rollback only. The migrate runner globs api/migrations/*.sql and does not enter this folder.
drop trigger if exists trg_sample_link_quo_quotations_lead_id on public.quo_quotations;
drop index if exists public.idx_quo_quotations_lead;
alter table public.quo_quotations drop column if exists lead_id;
