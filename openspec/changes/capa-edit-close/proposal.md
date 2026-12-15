# CAPA edit/close

**Change id:** `capa-edit-close`

## Why

Quality CAPA is create-only. Users cannot update fields or close corrective actions, so the QMS loop stops after logging. Gap register and module docs call this out as backlog.

## What changes

- Status vocabulary locked to NCR mirror: `open`, `in_review`, `closed` (DB check + API validation).
- `PATCH /api/v1/quality/capa/{id}` under `quality.capa_write`: title, description, status, due_date, ncr_id, assigned_user_id.
- On status `closed`: set `closed_at`. On reopen to `open` / `in_review`: clear `closed_at`.
- CAPA list/create/patch responses include `closed_at`.
- Capa page: edit modal with status; create path unchanged.
- Docs no longer say CAPA is create-only.

## What does NOT change

- Multi-level BOM, manufacturing WIP / job-costing depth, Operations Job costing, in-process QC, routing.
- NCR, QC requests, GR/WO inspection handlers.
- NAV LOCK protected files (`web/src/shell/**`, `web/src/App.tsx`, `permissionCodes.ts`, etc.).
- CAPA form-field Settings (existing debt).

## Done when

- Create CAPA still works (default `open`).
- Edit persists; close sets `closed_at`; reopen clears it.
- Invalid status rejected.
- `go test ./internal/modules/quality/...` passes.
- `npm run check:nav` and `npm run check:ui` pass for touched web files.
- Gap register / quality docs match shipped behavior.
