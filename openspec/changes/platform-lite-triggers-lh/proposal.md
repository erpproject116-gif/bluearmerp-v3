# Platform lite triggers + honesty (L+H)

**Change id:** `platform-lite-triggers-lh`

## Why

SME comparison marks Approvals/workflow Partial partly because lite automation lacks triggers for new lead, new quote, and payment. Overdue invoice needs a scheduler (deferred). Engine cutover remains Blocked on smoke.

## What changes

- Allow and emit: `crm.lead.created`, `quotation.created`, `finance.official_receipt.created`.
- Ops Automation UI lists the three new triggers; check:ui clean on that page.
- Honesty docs: overdue deferred; no Activepieces live claim; no API keys/native/app builder/e-sign as shipped.

## What does NOT change

- Activepieces cutover / `VITE_WORKFLOWS_ENGINE_URL`
- API keys, inbound workflow actions, overdue invoice job
- Native app, low-code builder, e-sign embeds
- NAV LOCK protected files
- Approval platform 087/088 rebuild

## Done when

- Three events in `allowedTriggers` and emitted post-create.
- UI can select them; `go test` + `check:nav` + path-scoped `check:ui` pass.
- Docs match deferred items.
