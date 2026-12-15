# Inventory stock adjustment wedge scan (Mode A)

**Change id:** `inventory-adjustment-scan`

## Why

Warehouse users scan item codes during stock adjustments. Label print and POS wedge exist; the adjustment modal has no scan field.

## What changes

- `inventoryScan` helper: exact `item_code` match (case-insensitive).
- Stock adjustment modal: scan + Enter adds a line or increments `qty_delta` by 1 for same item+location.
- Serial/lot-tracked items: toast only; no serial payload inventing.

## What does NOT change

- Camera scanning, POS catalog/`resolvePosScan`, approve/post paths, absolute counted-qty Mode B, barcode master table.

## Done when

- Typing/scanning an item code updates draft lines; unknown code toasts; save/approve unchanged.
