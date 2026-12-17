# CRM sales gaps — Phase 2 (customizable pipelines)

**Change id:** `crm-sales-gaps-phase2`

## Why

Lead statuses and opportunity stages are fixed in DB CHECKs and hardcoded UI. PH SMEs cannot rename, reorder, or add pipeline stages.

## What changes

- Tenant table `crm_pipeline_stages` (lead | opportunity) seeded with today’s keys for every tenant.
- Drop status/stage CHECKs; API validates writes against active tenant stages.
- Settings UI on existing Alert Rules settings page (no App.tsx / shell edits): rename label, reorder, add open stages; system keys cannot be deleted.
- Lead board + opportunity stage select load stages from API (labels), still store `stage_key`.

## Locked defaults

- System keys (seeded) are reserved: leads `new/contacted/qualified/lost/converted`; opportunities `prospect/qualification/proposal/negotiation/won/lost`.
- Convert-to-quotation still sets lead status key `converted` (must remain seeded).
- Tenants may rename labels, change sort_order, add non-system open stages, deactivate unused custom stages only.

## What does NOT change

- Quotation document kanban stages.
- Tags / smart lists / lead scoring / portal (Phase 3–4).
- NAV LOCK protected files.

## Done when

- Seeded stages exist per tenant; create/patch with old keys still works.
- Invalid stage key rejected.
- Settings can rename/reorder/add; board/select show labels from API.
- `go test` CRM; `check:nav` / `check:ui` clean on touched files.
