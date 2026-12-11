# RP4 — Stock, sales, purchase, CRM, production and service reports

<!-- nav-keep-as-is -->
> **Do not modify sidebar/header/nav components.** The existing sidebar (`<aside>` in `web/src/shell/AppShell.tsx` + `SidebarNav.tsx`) and header (`<header>` + `HeaderFeatureTabs`, module sub-navs) stay exactly as they are. Redesign only what renders inside `<main>` → `<ModuleAccessGate>`. Where a design image shows a different nav, ignore that nav — the code keeps the existing one. See `docs/uiux/reports/handoff/report-pages-fix/reference/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.

Read first: the **Files** block below. Branch: `uiux/report-pages-fix` (one branch for RP0–RP5; one PR per prompt, each cut from updated `main` after the previous prompt is merged). Edit **only** files allowed by `docs/uiux/reports/handoff/report-pages-fix/ALLOWLIST.md`. Tests run only against the **local** dev server and the **demo/test user** — never production, never real customer data.

## Files
**Read:** `docs/uiux/reports/handoff/report-pages-fix/START-HERE.md`, `docs/uiux/reports/handoff/report-pages-fix/ALLOWLIST.md` (§A this prompt's report pages, §B shared parts, §D read-only), `docs/uiux/reports/handoff/report-pages-fix/report-routes.csv` (rows with `prompt` = RP4), `docs/uiux/reports/handoff/report-pages-fix/reference/BI-AND-REPORTS.md`, `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`, `.cursor/rules/bluearm-report-pages.mdc` (copied in RP0)
**Edit (repo):** only the §A files listed for RP4 in `docs/uiux/reports/handoff/report-pages-fix/report-routes.csv`, presentation only; Simple layouts only when `simpleViewEnabled()` is true

## Do
0. **Do not modify sidebar/header/nav components.** No edits under `web/src/shell/**`, `App.tsx`, `routes/**`, theme/branding CSS, auth or permission files.
Stock status and ageing (A78), stock ledger / serial / lot (A79), sales orders and shipments (A80), purchase orders (A81), CRM reports and dashboards (A82), production / service / repair status (A84), plus the buying and sales-order report hubs (A29). `services/pages.tsx`: edit only inside `export function ServiceReportsPage`.

## Screens in this prompt (34)

| Route | Path | Design | Editable files |
|---|---|---|---|
| RT-0006 | `/app/after-sales/register-repair/status` | A84 | `modules/inventory/after-sales/RegisterRepairStatusPage.tsx` |
| RT-0013 | `/app/after-sales/repair-orders/status` | A67 A84 | `modules/inventory/after-sales/RepairOrderStatusPage.tsx`<br>`modules/inventory/after-sales/RepairOrderStatusReport.tsx` |
| RT-0027 | `/app/buying/reports` | A29 A81 | `modules/buying/reports/BuyingReportsHubPage.tsx`<br>`modules/buying/reports/PurchaseStatusPage.tsx` |
| RT-0029 | `/app/buying/reports/pre-invoicing` | A81 | `modules/buying/reports/PurchasePreInvoicingPage.tsx` |
| RT-0030 | `/app/buying/reports/purchase-status` | A81 | `modules/buying/reports/PurchaseStatusPage.tsx`<br>`modules/buying/reports/PurchaseStatusFilter.tsx` |
| RT-0047 | `/app/crm/dashboard` | A25 A62 A82 | `modules/crm/CrmDashboardPage.tsx` |
| RT-0050 | `/app/crm/leads/dashboard` | A25 A62 A82 | `modules/crm/CrmLeadsDashboardPage.tsx` |
| RT-0054 | `/app/crm/reports/conversion` | A62 A82 | `modules/crm/reports/ConversionFunnelReportPage.tsx` |
| RT-0055 | `/app/crm/reports/customer-quotations` | A82 | `modules/crm/reports/CustomerQuotationsReportPage.tsx`<br>`modules/crm/reports/CustomerQuotationsFilter.tsx`<br>`modules/crm/reports/CustomerQuotationsReport.tsx`<br>`modules/crm/reports/customerQuotationsFilters.ts` |
| RT-0056 | `/app/crm/reports/expired-quotations` | A82 | `modules/crm/reports/ExpiredQuotationsReportPage.tsx` |
| RT-0057 | `/app/crm/reports/item-demand` | A82 | `modules/crm/reports/ItemDemandReportPage.tsx` |
| RT-0058 | `/app/crm/reports/low-stock` | A78 | `modules/crm/reports/LowStockReportPage.tsx` |
| RT-0218 | `/app/inventory/reports/inv-book` | A79 | `modules/inventory/reports/InvBookReportPage.tsx` |
| RT-0219 | `/app/inventory/reports/inventory-status` | A78 | `modules/inventory/reports/InventoryStatusReportPage.tsx`<br>`modules/inventory/reports/FindStockUnitsModal.tsx`<br>`modules/inventory/reports/buildBranchCols.ts` |
| RT-0220 | `/app/inventory/reports/on-hand` | A19 A78 | `modules/inventory/reports/OnHandReportPage.tsx` |
| RT-0221 | `/app/inventory/reports/stock-ageing` | A78 | `modules/inventory/reports/StockAgeingReportPage.tsx` |
| RT-0222 | `/app/inventory/reports/stock-balance` | A19 A78 | `modules/inventory/reports/StockBalanceReportPage.tsx` |
| RT-0223 | `/app/inventory/reports/stock-ledger` | A79 | `modules/inventory/reports/StockLedgerReportPage.tsx` |
| RT-0234 | `/app/inventory/serial-lot/reports/balance` | A79 | `modules/inventory/serial-lot/SerialBalanceReportPage.tsx` |
| RT-0235 | `/app/inventory/serial-lot/reports/book` | A79 | `modules/inventory/serial-lot/SerialBookReportPage.tsx` |
| RT-0236 | `/app/inventory/serial-lot/reports/lot-book` | A79 | `modules/inventory/serial-lot/LotBookReportPage.tsx` |
| RT-0237 | `/app/inventory/serial-lot/reports/reconciliation` | A79 | `modules/inventory/serial-lot/SerialReconciliationReportPage.tsx` |
| RT-0238 | `/app/inventory/serial-lot/reports/status` | A79 | `modules/inventory/serial-lot/SerialStatusReportPage.tsx` |
| RT-0246 | `/app/inventory/stock-movements` | A19 A79 | `modules/inventory/StockMovementsPage.tsx` |
| RT-0298 | `/app/production/reports` | A66 A84 | `modules/production/ProductionReportsPage.tsx` |
| RT-0312 | `/app/purchase-order/reports/items-to-receive` | A14 A81 | `modules/purchase-order/reports/ItemsToReceiveReportPage.tsx` |
| RT-0313 | `/app/purchase-order/reports/po-analysis` | A81 | `modules/purchase-order/reports/POAnalysisReportPage.tsx` |
| RT-0378 | `/app/sales-order/reports` | A29 A80 | `modules/sales-order/reports/SalesOrderReportsHubPage.tsx` |
| RT-0379 | `/app/sales-order/reports/fulfillment-progress` | A80 | `modules/sales-order/reports/FulfillmentProgressReportPage.tsx` |
| RT-0380 | `/app/sales-order/reports/pending-shipment` | A80 | `modules/sales-order/reports/PendingShipmentPage.tsx` |
| RT-0381 | `/app/sales-order/reports/shipment-status` | A80 | `modules/sales-order/reports/ShipmentStatusPage.tsx` |
| RT-0382 | `/app/sales-order/reports/shipping-order-status` | A80 | `modules/sales-order/reports/ShippingOrderStatusPage.tsx` |
| RT-0383 | `/app/sales-order/reports/so-analysis` | A80 | `modules/sales-order/reports/SOAnalysisReportPage.tsx` |
| RT-0439 | `/app/services/reports` | A84 | `modules/services/pages.tsx` — edit only inside `export function ServiceReportsPage` |

For each: keep its fetch calls and permission checks; put the page inside `<div class="rpt-root">`; no own `h1`; with the master switch OFF (default) the report renders exactly as today (today's Run button and filters); with it ON, Simple view shows the answer first (KPI + short sentence + main table). No per-page Simple/Full toggle.

## Acceptance checks (every prompt)
1. **Nav pixel-unchanged:** `e2e/uiux/p02-nav-baseline.spec.ts` (aside + header only, 1440 / 1100 / 390 with drawer open and closed) passes with `maxDiffPixels: 0` against the RP0 baseline; `docs/uiux/reports/handoff/report-pages-fix/check-nav-unchanged.mjs` passes.
2. **Routes still resolve:** every route in `docs/uiux/reports/handoff/report-pages-fix/report-routes.csv` for this prompt opens without a console error; the 5 redirects still land on the same target; `npm run test:e2e:routes:full` passes.
3. **Data and permissions unchanged:** for each touched report, the list of API calls (method + path + query keys) recorded in RP0 is the same after the change; no new endpoint; no permission code added, removed or loosened; a user without the module still gets the existing `ModuleAccessGate` screen.
4. **Mobile OK at 390 px:** report content fits under the existing header/drawer with no sideways page scroll (wide tables scroll inside their own box); nothing hidden behind `FloorBottomNav` where it shows (bottom padding is added inside `.rpt-root` only).
5. **Honest states:** loading, empty, error and "no permission" states are real; government generators still say "Not yet available"; scheduled email and saved-view share/pin are not shown as working features; no real customer data in fixtures or screenshots.
6. **Scope:** `docs/uiux/reports/handoff/report-pages-fix/check-report-scope.mjs` passes — only allowlisted files changed.
7. **Master switch OFF = today:** with the master switch OFF (never set; default for every user incl. new users and the demo persona) each touched report matches its RP0 "before" screenshot at 1440 and 390 (content, `maxDiffPixels: 0`) and keeps today's Run Report button and filters. No Simple-only element (answer sentence, KPI row, question cards, Simple labels) is in the OFF DOM.
8. **One switch, presentation only:** no per-page Simple/Full control; the API calls recorded with the switch OFF and ON are identical; the same user sees the same rows, drill links and export in both modes.

## Red-team (check before saying done)
- **Scope creep:** did any edit reach the shell, routes, theme tokens, API, auth or a file in ALLOWLIST §D/§E? Did a "small refactor" sneak into a shared file? Revert it.
- **Shared-file regressions:** `ReportPageLayout`, `ReportTableStates`, `ReportDatePresets`, `ReportDateRangePicker`, `BiChart` are used by non-report screens (statutory books, items, production costs, sales-price batch grid, Home widgets). Default output must stay identical — prove it with a test for one non-report caller of each file you changed.
- **Permission leaks in drill-downs:** every new clickable number/row links only when `hasPermission(me, permissionCodeForHref(href), "read")` is true; otherwise it renders as plain text (no hidden link, no prefetch). Never put data in the drill view that the report's API response didn't already return. No URL that exposes a document id to someone who can't open that document.
- **Export / print:** Export still goes through the existing `/bi/export/{reportKey}` proxy or the existing `downloadReportCsv` — never a new client-side dump of more columns than the screen shows; print pages show the same rows as the screen.
- **Saved views:** stay private per user (code filters by `tenant_id` + `user_id`); do not add share, pin-for-team or schedule UI that pretends to work.
- **Auto-run:** if a report runs on open when the master switch is ON, it must use the same default filters and must not fire a heavier query than the existing Run button did; with the switch OFF the Run button and today's behaviour stay.
- **Simple leaking into Full:** does any Simple-only path run with the master switch OFF (default props, CSS that applies without a class, "runs on open" replacing Run, Simple labels)? Gate it behind `simpleViewEnabled()`.
- **Second mode store:** any `reportMode.ts`, `?mode=` query or per-page toggle that could turn Simple on? Remove it.
- **Default ON by accident:** is the switch ON for new users or the demo persona (build flag, onboarding step)? It must be OFF.
- **Stale claims:** re-check against the latest code before writing that something exists.
- **Master switch backend:** IDOR on `/users/me/ui-preferences` (any id in path/query/body) · mass assignment on the users PATCH (strict decoding must reject unknown fields) · migration locking a large `users` table (`set local lock_timeout`) · stale localStorage cache showing ON (server wins on load; cache keyed by tenant+user; sign-out clears the signal) · out-of-order PATCH responses.

## Master switch backend — acceptance (B1–B8)
Full list: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md` §Backend. B1 after migration every existing/new/demo user is OFF · B2 cross-device sync · B3 self only, no id accepted · B4 tenant isolation · B5 401 unauthenticated · B6 OFF = today's screens · B7 migration reversible (manual rollback file) · B8 lock-safe migration.

## Finish
Before you finish this prompt, run from `web/`:
```
node scripts/check-nav-unchanged.mjs origin/main
node scripts/check-report-scope.mjs ../docs/uiux/reports/handoff/report-pages-fix/allowlist.json origin/main
npx tsc -b && npm run test:unit && npm run lint --if-present
npx playwright test e2e/uiux/p02-nav-baseline.spec.ts e2e/uiux/reports
```
All must pass. If a protected or non-allowlisted file seems to need a change, STOP and write the reason in `docs/uiux/reports/BLOCKERS.md` instead of editing it.
