# Inventory pick-wave board (read-only)

**Change id:** `inventory-pick-wave-board`

## Why

`GET /api/v1/inventory/pick-waves` already returns SO lines by delivery date, but there is no UI. Embedding a read-only board on Stock workspace avoids NAV LOCK route/shell changes.

## What changes

- Stock workspace: delivery date (+ optional location) → pick-wave lines table.
- Read-only; no release handoff, no new WMS documents.

## What does NOT change

- `shell/**`, `App.tsx`, WMS nav, SO release posting, persisted pick-wave tables.

## Done when

- Choosing a delivery date shows lines or an empty state; no stock mutation.
