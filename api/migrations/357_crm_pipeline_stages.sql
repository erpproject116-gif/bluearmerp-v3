-- Tenant-customizable CRM lead/opportunity pipeline stages.
begin;

create table if not exists public.crm_pipeline_stages (
  id bigserial primary key,
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  entity_kind text not null
    check (entity_kind in ('lead', 'opportunity')),
  stage_key varchar(50) not null,
  label varchar(100) not null,
  sort_order int not null default 0,
  is_system boolean not null default false,
  is_active boolean not null default true,
  is_won boolean not null default false,
  is_lost boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, entity_kind, stage_key)
);

create index if not exists idx_crm_pipeline_stages_list
  on public.crm_pipeline_stages (tenant_id, entity_kind, sort_order, id);

-- Seed every tenant with today's fixed keys (idempotent).
insert into public.crm_pipeline_stages (
  tenant_id, entity_kind, stage_key, label, sort_order, is_system, is_active, is_won, is_lost
)
select t.id, v.entity_kind, v.stage_key, v.label, v.sort_order, true, true, v.is_won, v.is_lost
from public.tenants t
cross join (
  values
    ('lead', 'new', 'New', 10, false, false),
    ('lead', 'contacted', 'Contacted', 20, false, false),
    ('lead', 'qualified', 'Qualified', 30, false, false),
    ('lead', 'converted', 'Converted', 40, true, false),
    ('lead', 'lost', 'Lost', 50, false, true),
    ('opportunity', 'prospect', 'Prospect', 10, false, false),
    ('opportunity', 'qualification', 'Qualification', 20, false, false),
    ('opportunity', 'proposal', 'Proposal', 30, false, false),
    ('opportunity', 'negotiation', 'Negotiation', 40, false, false),
    ('opportunity', 'won', 'Won', 50, true, false),
    ('opportunity', 'lost', 'Lost', 60, false, true)
) as v(entity_kind, stage_key, label, sort_order, is_won, is_lost)
on conflict (tenant_id, entity_kind, stage_key) do nothing;

-- Drop fixed CHECKs so tenant stages can extend beyond the seed set.
alter table public.crm_leads drop constraint if exists crm_leads_status_check;
alter table public.crm_opportunities drop constraint if exists crm_opportunities_stage_check;

commit;
