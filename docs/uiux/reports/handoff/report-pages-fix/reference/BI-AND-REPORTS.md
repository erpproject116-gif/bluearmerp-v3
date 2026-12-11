# Dashboards, reports and insights (BI) — v1.3

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.


Scope: every dashboard, report, insight, ledger, aging, status, print and saved-view screen in BlueArmERP
(commit cdd8234f). Route list with code facts: `inventory/bi-reports.csv` (99 routes). Gallery:
`design-system/bi-gallery.html` → `design-system/png/bi/*.png`, sheet `module-sheets/bi-components.png`.
Mockups are proposals with fictional sample figures (Duyan Home & Grocery); nothing here was taken from live data.

## 1. What the code does today (facts from the source)

| Finding | Evidence |
|---|---|
| 31 of 94 BI screens use the shared `ReportPageLayout`; the table stays empty until the user presses **Run Report** | `web/src/shared/reports/ReportPageLayout.tsx`; `run_button` column in bi-reports.csv |
| Export is client-side Print / CSV / Excel / PDF via `GridExportButtons`; 44 BI screens have no export or print at all | `export_print` column |
| Only 3 BI screens draw a chart (`shared/charts/BiChart.tsx`, Financial Insights month chart) | `charts` column |
| 37 screens link from a row to another screen; none links from a *number* to the documents behind it | `drill_targets` column |
| Financial Insights already has plain labels (Sales, Cost of the goods, Shop costs, Profit after everything, Money customers owe, Money you owe, Cash), 7 compare options, "Why did this change?" contributors and a plain-language explanation | `FinancialInsightsPage.tsx` (WHY_METRICS, COMPARISON_OPTIONS, `/finance/insights/contributors`, copilot ask) |
| Government reports: SSS R3, PhilHealth RF-1, Pag-IBIG MCRF, BIR 1601-C, 2316, alphalist 1604-C, DOLE are shown but their generators are disabled ("Needs backend"); only the withholding table is live | `GovernmentReportsPage.tsx`, `/hr/government-reports/withholding` |
| Saved views exist (`/bi/saved-views`, favourites, recent, `/bi/export/`) but are only on the Saved views page and the reports index | `SavedViewsPage.tsx`, reports index |
| 5 routes are redirects, not screens: `/finance/reports/balance-sheet`, `/profit-and-loss`, `/trial-balance` → acct-i; `/dashboard/period-summary` → `/app/reports#reports-bi`; `/portal/dashboard` → `/app/hr/client-portal` | `App.tsx`, `PortalDashboardPage.tsx` |

## 2. Principles
1. **Answer a question, not show a table.** Every report title is the question it answers ("Who owes me, and how late?"), the formal name follows in brackets.
2. **Show it at once (Simple view only).** When the master switch is ON, reports run with sensible defaults when opened (this month, all branches the user may see), "Run Report" is hidden and changing a filter re-runs after 300 ms. **With the master switch OFF (default) the report keeps today's Run Report button and behaviour exactly.**
3. **Every number explains itself.** KPI cards carry one plain line on what the number means. Every underlined number drills to the documents behind it.
4. **Say what the figures are.** The report header always shows as-of date, basis, scope and whether the period is closed or fresh.
5. **Same numbers everywhere.** A KPI, a statement line and a drill list for the same thing must total the same (mockups were checked: balance sheet balances, cash flow ties to cash, TB debits = credits, aging totals = "Customers owe you").
6. **Full mode keeps today's grids, and it is the default.** Simple mode adds the layer inside the content area **only when the master switch "Enable Simple view" is ON** (Customize Home panel; default OFF for every user). No per-page "Simple view / Full view" control in the report header (removed).
7. **Existing nav stays.** Every report renders under the existing header and its sub-navigation (Acct-I tabs, Serial/Lot tabs, Collective invoicing tabs, feature tabs) and next to the existing sidebar. The report does not render its own `h1` page title (the shell's `pageTitle()` is the title); it starts with the question line, the filter bar and the report header. Mockup chrome (sidebar, top bar, bottom tabs) is illustrative only.

## 3. Components (P01)

| Component | Use | Spec |
|---|---|---|
| `KpiCard` | dashboards, top of every report | label (+icon) · value (tabular) · change pill · optional 8-point sparkline · **meaning line** (one sentence, plain words, may be Taglish in helper text). Tone is set by the metric: costs going up = `bad`, cash going up = `good`. Click → the report; long-press/hover → "How this is counted". |
| `PeriodCompare` | any report with a period | two chips: period + compare. Options from code: previous month, same month last year, previous quarter, same quarter last year, YTD vs prior YTD, previous equivalent period, custom. Change column shows ▲/▼ and amount; % only when the base ≠ 0. |
| `FilterBar` | every report | sticky under the page header; chips (period, compare, branch, then the report's own: customer, item, account, status); "+ Filter" for the rest; saved-view picker on the right. Phone: chips scroll sideways, "Filter" opens a bottom sheet. |
| `SavedViews` | filter bar + A90 + A29 | save the current filters with a name; uses `/api/v1/bi/saved-views` (list/get/create/patch/delete, permission `bi.saved_views`). **In code views are private to the user** (`tenant_id` + `user_id` in `api/internal/modules/bi/saved_views.go`): pin to Home, share with a role and scheduled email are **proposals**, not available until backend exists. |
| `ReportHeader` | every report | as-of / period · basis (accrual, posted entries only) · scope (branches) · freshness: `Closed 2 Dec, 5:40 PM` (green) or `Updated 9 Dec, 11:20 PM` or stale (amber). Actions: Save view, Export ▾, Print. |
| `DrillPopover` | any underlined number (`.num`) | level 1 grouping (branch / customer / account) → level 2 documents → open the document in the Guided transaction layout with its document trail (GUIDED-TRANSACTION.md, A37/A41). Desktop: popover anchored right; phone: bottom sheet. Max 3 levels, breadcrumb back. |
| `StatementTable` | balance sheet, P&L, cash flow, fund statement, TB | levels L0 section (caps, muted) · L1 line (chevron only when it has L2 detail) · L2/L3 indented 16/32 px · subtotal (top rule, bold) · total (heavy rule + double underline). Negatives in brackets. Columns: current · compare · change. Expand/collapse all. Phone: label + current only, compare behind a tap. |
| `AgingBar` | AR/AP aging, stock ageing | one stacked bar, 5 fixed buckets (Not yet due/fresh, 1–30, 31–60, 61–90, over 90) using classes `.age0`–`.age4` (cool → hot), legend with amount and share. No pie. Buckets are filters. |
| `StatusBoard` | receipt/payment status, shipments, collective invoicing, discount status | columns per plain status (Not paid, Partly paid, Late, Paid) with counts; cards link to the document. Phone: tabs + cards. |
| `ExportMenu` | report header | PDF (as shown, with header and page x of y) · Excel (raw numbers) · CSV · Print. Uses today's `GridExportButtons` / API CSV. |
| `PrintLayout` | print slips, status prints, statements, BIR | A4 portrait; business name, TIN, period, printed date/time, page x of y, signature lines where the paper is signed. BIR forms keep the government layout exactly (T9). |
| `StaleBanner`, `NoPermission`, `ReportEmpty`, `ReportSkeleton`, `ReportError` | every report | see §6 |
| `RotateHint` | phone, tables with > 3 columns | quiet one-line hint with `bi-rotate` icon; never a modal. |
| `QuestionHub` | A29 reports hub | search "What do you want to know?", saved-view strip, 4 KPIs, question cards grouping reports. |

CSS: the "v1.3 BI" block in `design-system/ui.css` (`.rh .fbar .fchip .views .kp .spark .num .stmt .agebar .board .drill .qsearch .qcard .hb .funnel .paper .rot .lock`).

## 4. BI template variants (for routes without their own mockup)
| Code | Name | Layout |
|---|---|---|
| BI-H | Hub / catalog | QuestionHub (A29) |
| BI-D | Dashboard | KPI row → "needs attention" list → 1–2 charts → links (A68, A85–A88) |
| BI-FS | Financial statement | ReportHeader + StatementTable (A69, A70, A72, A30) |
| BI-LG | Ledger / book | opening · added · taken off · closing KPIs + running-balance table with DrillPopover (A71, A76, A79) |
| BI-AG | Aging | AgingBar + per-party cards/table, bucket filters (A73, A74, A78) |
| BI-SN | Snapshot / balance | as-of header, KPIs, grouped table (on hand, credit balance, serial/lot balance) |
| BI-ST | Status board | StatusBoard + list (A77, A80 shipment part) |
| BI-AN | Analysis / compare | PeriodCompare + "why did this change" bars + table (A75, A80–A82, A84) |
| BI-GOV | Government / statutory | form cards with due date, status and honest "not yet available" (A83) |
| BI-PR | Printable | settings panel + A4 preview (A89) |
| BI-SV | Saved views | A90 |

Routes on a template (no own mockup): RT-0118 acct-inventory reconciliation (BI-AN), RT-0399 collective invoicing status (BI-ST), RT-0406 customer credit balance (BI-SN), RT-0407 discount status (BI-ST).

## 5. Charts — see CHARTS.md §BI (v1.3)

## 6. States
| State | Rule |
|---|---|
| Loading | skeleton of the real layout after 300 ms; KPI values never show 0 while loading |
| Empty | says why ("No sales in this period yet") + one action (change period / make the first sale) |
| No permission | lock card naming the permission and who can grant it ("Ask Mark Abella (Owner) for Finance reports"); never a blank page or raw 403 |
| Stale | amber banner when data is older than the refresh window or new postings exist; Refresh in place |
| Error | keeps filters, says what happened in plain words, Try again |
| Not available (code) | for features that need backend (government generators): "Not yet available" with what to do meanwhile; never a fake button |

## 7. Export, print, PDF and BIR
- Exports carry the same header (business, TIN, period/as-of, basis, printed by/at).
- Excel/CSV export raw numbers (no ₱, no thousands separators) with the column names shown on screen.
- Print/PDF: A4 portrait, repeat table header on every page, page x of y, no navigation chrome, black on white.
- BIR printables (2307, 1601-C, 2316, alphalist, sales slips) follow the official layout pixel for pixel; Simple mode only changes the screen *around* them.

## 8. Phone (390 px)
Cards instead of wide tables (one card per row: name, the one number that matters, status chip). Statements show label + current column. KPI grid 2 per row, sparklines hidden. Filter chips scroll sideways. Drill opens a bottom sheet. Rotate hint for anything with > 3 columns.

## 9. Icons and motion
16 BI icons added to the Lucide subset (`icons/registry.json`, group `bi`): bi-bar, bi-line, bi-pie, bi-drill, bi-saved, bi-pin, bi-compare, bi-aging, bi-statement, bi-table, bi-target, bi-gauge, bi-funnel, bi-stale, bi-balance, bi-rotate. Same 2 px stroke and sizes as v1.1; always with a label.
Motion: reuses the v1.1 tokens (`sweep` skeleton, `press`, `toast`, `float` for empty states) and adds three, listed in ICONS-AND-MOTION.md §4 (v1.3): **count** (KPI value counts up once on first load, 320 ms `--duration-slower`, `--ease-out-strong`), **plot** (chart series reveal once, `clip-path` left→right, 450 ms `--duration-deliberate`), **unfold** (statement expand/collapse and drill popover, 180 ms height/opacity). No idle loops. All off under `prefers-reduced-motion` (numbers show final values at once).

## 10. Design map
| ID | Screen | Variant | Main routes |
|---|---|---|---|
| A29 | Reports hub "What do you want to know?" (redo) | BI-H | /app/reports, finance/buying/selling/sales-order/hr reports hubs, site map |
| A68 | Financial Insights | BI-D | /app/finance/acct-i/financial-insights |
| A69 | Balance sheet | BI-FS | acct-i/reports/balance-sheet |
| A70 | Cash flow (+ fund statement, cash book) | BI-FS | cash-flow-statement, fund-statement, cash-book |
| A71 | General ledger with drill-down | BI-LG | general-ledger, cash-book |
| A72 | Trial balance | BI-FS | trial-balance |
| A73 | AR aging | BI-AG | ar-aging, ar-aging-details, ar-by-customer, receivable-status |
| A74 | AP aging | BI-AG | ap-aging, ap-aging-details, ap-by-vendor, payable-status |
| A75 | Budget vs actual | BI-AN | budget-vs-actual, budgets, budgets/:id |
| A76 | Customer / supplier book | BI-LG | customer-vendor-book (AR/AP, II), ar-ap-status |
| A77 | Receipt and payment status | BI-ST | receipt-status, official-receipt-status, supplier-payment-status, si-receipt-status |
| A78 | Stock status and ageing | BI-AG | inventory-status, stock-ageing, on-hand, stock-balance, low-stock |
| A79 | Stock ledger, serial and lot | BI-LG | stock-ledger, inv-book, stock-movements, serial-lot reports |
| A80 | Sales orders and shipments | BI-AN | so-analysis, fulfillment, pending-shipment, shipment status |
| A81 | Purchase orders | BI-AN | po-analysis, items-to-receive, pre-invoicing, purchase-status |
| A82 | Leads to customers (CRM) | BI-AN | crm reports, crm dashboards |
| A83 | People and government reports | BI-GOV | hr/government-reports, hr/reports |
| A84 | Production and service reports | BI-AN | production/reports, services/reports, repair status |
| A85 | Goals (OKR) | BI-D | okr/dashboard |
| A86 | Operations dashboard | BI-D | operations/dashboard, sop/dashboard |
| A87 | Platform usage analytics | BI-D | platform-command analytics (platform staff only) |
| A88 | Client portal home | BI-D | /portal/dashboard → /app/hr/client-portal |
| A89 | Printable layout | BI-PR | 8 print routes |
| A90 | Saved views | BI-SV | /app/reports/saved-views |
