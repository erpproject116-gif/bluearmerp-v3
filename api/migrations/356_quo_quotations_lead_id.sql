-- Durable lead → quotation link for CRM funnel / source attribution.
begin;

alter table public.quo_quotations
  add column if not exists lead_id bigint references public.crm_leads(id) on delete set null;

create index if not exists idx_quo_quotations_lead
  on public.quo_quotations (tenant_id, lead_id)
  where deleted_at is null and lead_id is not null;

-- Backfill from opportunities that already point at a quotation.
update public.quo_quotations q
set lead_id = o.lead_id
from public.crm_opportunities o
where o.tenant_id = q.tenant_id
  and o.quotation_id = q.id
  and o.lead_id is not null
  and q.lead_id is null;

drop trigger if exists trg_sample_link_quo_quotations_lead_id on public.quo_quotations;
create trigger trg_sample_link_quo_quotations_lead_id
  before insert or update of lead_id on public.quo_quotations
  for each row execute function public.sample_link_guard('crm_leads', 'lead_id', 'id');

commit;
