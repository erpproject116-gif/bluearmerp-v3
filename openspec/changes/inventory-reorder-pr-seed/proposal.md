# Inventory reorder → purchase request seed

**Change id:** `inventory-reorder-pr-seed`

## Why

Low-stock alerts show shortfall but do not help create a buy list. PH SMEs need a path from below-reorder rows to a draft purchase request without silent auto-posting.

## What changes

- Stock workspace safety alerts: multi-select (same location only), limit 50.
- Primary action stages `docSeed` for `purchase_request` with qty = shortfall, then navigates to `/app/purchase-request/purchase-requests/new`.
- Disclaimer: open PR/PO qty is not deducted; partner left blank.

## What does NOT change

- Purchase-request API, silent POST create, On Hand / CRM low-stock reports.
- NAV / shell / App.tsx, preferred supplier, MRP/EOQ.

## Done when

- Same-location selection seeds PR modal lines with shortfall qtys; nothing saved until user Save.
- Cross-location selection is blocked with a clear message.
