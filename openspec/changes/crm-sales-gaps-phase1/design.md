# Design — crm-sales-gaps-phase1

## Source vocabulary (interim)

Stored in existing `crm_leads.source` (`varchar(50)`). No new sources table.

UI options: `manual`, `referral`, `walk_in`, `web`, `facebook`, plus Other → trimmed free text (max 50). Empty → `manual` (existing API behavior).

## Lead → quote link

- Add `quo_quotations.lead_id` nullable FK → `crm_leads(id)` ON DELETE SET NULL.
- `convertLeadToQuotation` writes `lead_id`.
- Backfill: set from `crm_opportunities` where `quotation_id` and `lead_id` are set.
- Historical converts without opportunity link remain `NULL` (unknown origin).

## Funnel contract

API `GET /api/v1/crm/reports/conversion-funnel` returns JSON array:

```json
[{ "stage": "leads", "label": "Leads", "count": 12 }, ...]
```

Stages in order: `leads`, `qualified`, `converted`, `quotations`, `sales_orders`, `sales`.

Date range: lead stages use `created_at::date`; document stages use `order_date` (unchanged for SO/sales).

Optional `source` query: filters lead stages by `crm_leads.source`; quotations via `lead_id`; SOs via `source_quotation_id` → quote.lead_id; sales via `source_sales_order_id` → SO → quote.

Released-lines removed from primary funnel (non-comparable grain).

## Leads-by-source UI without new route

NAV LOCK blocks `App.tsx` / `permissionCodes.ts`. Catalog `WebPath` = `/app/crm/leads/dashboard`. Report panel lives under `web/src/modules/crm/reports/LeadsBySourceReportPanel.tsx` and is composed into the leads dashboard for analytics users. Do not edit SellingWorkspace or ReportsIndex solely to feature the report (those files fail check:ui when touched).
