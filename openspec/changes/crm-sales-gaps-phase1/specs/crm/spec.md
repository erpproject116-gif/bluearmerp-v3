# CRM Phase 1 — lead source and funnel

## Requirements

### Lead source

- System SHALL persist `crm_leads.source` from create/patch (default `manual` when empty).
- UI SHALL allow selecting interim source options or Other free text.
- List API SHALL support `?source=` exact match filter.
- Leads grid SHALL show a Source column and Source filter.

### Leads by source report

- System SHALL expose `GET /api/v1/crm/reports/leads-by-source` and CSV export under CRM analytics.
- Report SHALL group counts by source and status.
- Catalog SHALL list key `leads_by_source` with WebPath `/app/crm/leads/dashboard`.

### Lead–quotation link

- `quo_quotations.lead_id` SHALL be nullable FK to `crm_leads`.
- Convert-to-quotation SHALL set `lead_id` on the created quotation.
- Existing rows SHALL be backfilled from opportunities when possible.

### Conversion funnel

- Funnel SHALL include lead stages before quotations and return a stage array.
- Primary stages SHALL be leads, qualified, converted, quotations, sales_orders, sales.
- Funnel SHALL accept optional `source` filter as designed.
- Released-lines SHALL NOT appear as a primary funnel stage.
