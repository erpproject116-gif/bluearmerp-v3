# Mobile responsive — progress report

Date: 2026-12-17 (Asia/Manila)  
Branch: `feat/mobile-responsive`  
Audit source: `mobile-responsive-2026-12-17` (main @ `99e6458` / current includes #220)

## Shipped in this change

### Phase 1 (shared — approved)
- `inputClass` / `toolbarControlClass`: `text-base sm:text-sm` (no iOS zoom)
- `Modal` / `WideEntityModal`: phone bottom sheets + sticky footers / safe-area
- Sheet helper classes exported from `Modal.tsx` for hand-built overlays
- `EditableLineGrid` + `InvoiceLineItemsTable`: phone line cards
- Shared pickers: Item / Sales invoice / Supplier invoice → sheet shells; `vh`→`dvh` on shared helpers

### Phase 2 (critical line editors)
Phone cards for Sales, Quotation, Sales Order, Purchase Request, Stock Adjustment, Location Transfer grids.

### Phase 3+ (High + Medium/Low batches)
- High overlays → sheet pattern across HR, finance, POS, platform, settings, quotation, etc.
- High `table-no-scroll`: wrap with `overflow-x-auto max-w-full` (~21 pages/modals; HR wraps already present n/a)
- Medium/Low: mechanical `vh`→`dvh`, overlay sheets, form grid stack, tap targets in modules (~67+ files)

## Still blocked / out of scope
See `NEEDS-OK.md`: shell `AppShell`/`DesktopPreferredHint`, `index.css` resizer, Baiko.

## Not fully done (honesty)
- Not every Medium/Low CSV row was hand-verified in a browser.
- Card lists for every `table-no-card` row were not built (scroll wrap preferred).
- Before/after screenshots at 360/390/768/1024 were not captured (no signed-in harness in this run).
- Print CSS left unchanged on purpose.

## Checks run
- `npm run check:nav` — OK  
- `node scripts/check-ui-rules.mjs` — clean  
- `npx tsc -b` — pass  

## Deploy note
Web-only → Vercel Production after merge. ECS not triggered (no `api/**`).
