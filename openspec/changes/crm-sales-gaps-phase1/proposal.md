# CRM sales gaps — Phase 1

**Change id:** `crm-sales-gaps-phase1`

## Why

PH SMEs cannot tell which lead sources convert, and the CRM conversion funnel starts at quotations — leads lost before a quote are invisible. Lead → quotation also has no durable FK on `quo_quotations`.

## What changes

- Lead **source** exposed in create/edit UI (fixed interim options + Other), grid column, and `?source=` list filter.
- **Leads by source** report API + CSV + catalog; UI hosted on existing Leads dashboard (no App.tsx / permissionCodes edits — NAV LOCK).
- Nullable `quo_quotations.lead_id`; set on convert-to-quotation; backfill via opportunities.
- Conversion funnel stages: Leads → Qualified → Converted → Quotations → Sales orders → Sales; API returns stage **array**; optional source filter; released-lines dropped from primary funnel.

## What does NOT change

- Custom pipelines, tags, smart lists, lead scoring, portal accept/pay/reorder (follow-on phases).
- Recurring invoices / milestone billing.
- Client health score.
- NAV LOCK protected files (`web/src/shell/**`, `web/src/App.tsx`, `permissionCodes.ts`, etc.).

## Done when

- Non-manual source persists and filters on the leads list.
- By-source report + CSV match `GROUP BY source` (and status breakdown).
- Convert stores `lead_id` on the quotation; source guard test passes.
- Funnel page renders lead stages from the array contract.
- `go test` on CRM package; `npm run check:nav` + `check:ui` when UI changed.
