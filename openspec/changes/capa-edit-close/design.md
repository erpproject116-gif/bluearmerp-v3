# Design — capa-edit-close

## Status lifecycle

Same set as NCR: `open`, `in_review`, `closed`.

- Any transition among the three is allowed (including open → closed).
- `closed` → set `closed_at = now()`.
- Leave `closed` → `closed_at = null`.
- `ncr_id` remains optional; close does not require a linked NCR.

## Schema

`qms_capa_records` already has `closed_at`. Migration adds a check constraint after normalizing unknown statuses to `open`.

## API

Mirror `patchNcr` shape: partial JSON body, tenant-scoped update, audit `quality.capa.update`.

Create continues to default status to `open`. Non-empty create status must pass the same validator so the check constraint cannot 500.

## UI

Edit modal on existing `CapaPage` only: title, description, due date, status. No draft on edit. Status control uses `Button` / `FilterChip` (no raw `<select>` — check:ui).
