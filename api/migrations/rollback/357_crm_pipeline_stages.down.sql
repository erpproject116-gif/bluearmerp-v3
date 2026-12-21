-- Manual rollback only. Re-adds CHECKs only if all rows use the original keys.
drop table if exists public.crm_pipeline_stages;
alter table public.crm_leads drop constraint if exists crm_leads_status_check;
alter table public.crm_leads
  add constraint crm_leads_status_check
  check (status in ('new', 'contacted', 'qualified', 'lost', 'converted'));
alter table public.crm_opportunities drop constraint if exists crm_opportunities_stage_check;
alter table public.crm_opportunities
  add constraint crm_opportunities_stage_check
  check (stage in ('prospect', 'qualification', 'proposal', 'negotiation', 'won', 'lost'));
