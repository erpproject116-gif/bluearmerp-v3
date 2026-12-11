# P19 — Dashboards, reports and insights (BI)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** Do not modify sidebar/header/nav components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign only the content area inside `<main>`. Mockups that show a different sidebar, top bar or bottom tabs are content references only; the code keeps the existing nav. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Paste after the master prompt. Previous phase gate must be green. Scope file: `scope/P19-scope.csv` (166 inventory rows: 81 route, 50 table, 13 modal, 19 form, 3 tab).

## Target screens (match layout, words and states; not every pixel)

| Mockup | Template | Before (rendered from code) | After |
|---|---|---|---|
| A68 Financial Insights: plain-language cash, profit, owed-to-you, you-owe and alerts | BI-D | `visual-reference/before-after/A68-financial-insights-desktop.png` | `visual-reference/after/A68-financial-insights-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A68-financial-insights.html` |
| A69 Balance sheet (what you own and owe) with expand/collapse and drill-down | BI-FS | `visual-reference/before-after/A69-balance-sheet-desktop.png` | `visual-reference/after/A69-balance-sheet-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A69-balance-sheet.html` |
| A70 Cash flow statement with cash bridge (and fund statement / cash book family) | BI-FS | `visual-reference/before-after/A70-cash-flow-desktop.png` | `visual-reference/after/A70-cash-flow-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A70-cash-flow.html` |
| A71 General ledger with drill-down from any number to the document trail | BI-LG | `visual-reference/before-after/A71-general-ledger-desktop.png` | `visual-reference/after/A71-general-ledger-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A71-general-ledger.html` |
| A72 Trial balance with balance check | BI-FS | `visual-reference/before-after/A72-trial-balance-desktop.png` | `visual-reference/after/A72-trial-balance-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A72-trial-balance.html` |
| A73 Customers who owe you, by how late (AR aging) with buckets and details | BI-AG | `visual-reference/before-after/A73-ar-aging-desktop.png` | `visual-reference/after/A73-ar-aging-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A73-ar-aging.html` |
| A74 Suppliers you owe, by how late (AP aging) with buckets and details | BI-AG | `visual-reference/before-after/A74-ap-aging-desktop.png` | `visual-reference/after/A74-ap-aging-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A74-ap-aging.html` |
| A75 Budget vs actual with plain over/under lines | BI-AN | `visual-reference/before-after/A75-budget-vs-actual-desktop.png` | `visual-reference/after/A75-budget-vs-actual-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A75-budget-vs-actual.html` |
| A76 Customer / supplier statement (customer-vendor book) | BI-LG | `visual-reference/before-after/A76-customer-vendor-book-desktop.png` | `visual-reference/after/A76-customer-vendor-book-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A76-customer-vendor-book.html` |
| A77 Receipt / payment status board (customers and suppliers) | BI-ST | `visual-reference/before-after/A77-receipt-payment-status-desktop.png` | `visual-reference/after/A77-receipt-payment-status-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A77-receipt-payment-status.html` |
| A78 Stock status and stock ageing (slow movers) | BI-AG | `visual-reference/before-after/A78-inventory-status-ageing-desktop.png` | `visual-reference/after/A78-inventory-status-ageing-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A78-inventory-status-ageing.html` |
| A79 Stock ledger (item history) with lot / serial view | BI-LG | `visual-reference/before-after/A79-stock-ledger-serial-lot-desktop.png` | `visual-reference/after/A79-stock-ledger-serial-lot-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A79-stock-ledger-serial-lot.html` |
| A80 Customer orders analysis and shipment status | BI-AN | `visual-reference/before-after/A80-so-analysis-shipment-desktop.png` | `visual-reference/after/A80-so-analysis-shipment-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A80-so-analysis-shipment.html` |
| A81 Supplier orders analysis (on time, complete, returns) | BI-AN | `visual-reference/before-after/A81-po-analysis-desktop.png` | `visual-reference/after/A81-po-analysis-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A81-po-analysis.html` |
| A82 CRM conversion funnel and pipeline report (with quote follow-up reports) | BI-AN | `visual-reference/before-after/A82-crm-conversion-desktop.png` | `visual-reference/after/A82-crm-conversion-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A82-crm-conversion.html` |
| A83 People reports and government reports (SSS, PhilHealth, Pag-IBIG, BIR) | BI-GOV | `visual-reference/before-after/A83-hr-gov-reports-desktop.png` | `visual-reference/after/A83-hr-gov-reports-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A83-hr-gov-reports.html` |
| A84 Production reports (output, waste, yield) and service reports | BI-AN | `visual-reference/before-after/A84-production-service-reports-desktop.png` | `visual-reference/after/A84-production-service-reports-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A84-production-service-reports.html` |
| A85 Goals (OKR) dashboard | BI-D | `visual-reference/before-after/A85-okr-dashboard-desktop.png` | `visual-reference/after/A85-okr-dashboard-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A85-okr-dashboard.html` |
| A86 Operations dashboard (tasks by status, due, overdue, budget) | BI-D | `visual-reference/before-after/A86-operations-dashboard-desktop.png` | `visual-reference/after/A86-operations-dashboard-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A86-operations-dashboard.html` |
| A87 Platform usage analytics (platform staff only) | BI-D | `visual-reference/before-after/A87-platform-analytics-desktop.png` | `visual-reference/after/A87-platform-analytics-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A87-platform-analytics.html` |
| A88 Client portal home (target of /portal/dashboard redirect) | BI-D | `visual-reference/before-after/A88-portal-dashboard-desktop.png` | `visual-reference/after/A88-portal-dashboard-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A88-portal-dashboard.html` |
| A89 Printable layout: print slips and status prints (A4, BIR-friendly) | BI-PR | `visual-reference/before-after/A89-print-slips-desktop.png` | `visual-reference/after/A89-print-slips-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A89-print-slips.html` |
| A90 Saved views: name, pin, share and reuse report filters | BI-SV | `visual-reference/before-after/A90-saved-views-desktop.png` | `visual-reference/after/A90-saved-views-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A90-saved-views.html` |

## Inventory IDs in scope

- Routes: RT-0006, RT-0013, RT-0014, RT-0027, RT-0028, RT-0029, RT-0030, RT-0047, RT-0050, RT-0054, RT-0055, RT-0056, RT-0057, RT-0058, RT-0080, RT-0084, RT-0085, RT-0086, RT-0087, RT-0088, RT-0090, RT-0101, RT-0102, RT-0118, RT-0119, RT-0120, RT-0121, RT-0122, RT-0123, RT-0124, RT-0125, RT-0127, RT-0128, RT-0129, RT-0130, RT-0131, RT-0133, RT-0135, RT-0136, RT-0184 … (+41 more in scope CSV)
- Tabs: TB-0180, TB-0181, TB-0182
- Modals: MD-0025, MD-0026, MD-0027, MD-0097, MD-0103, MD-0104, MD-0157, MD-0166, MD-0174, MD-0175, MD-0176, MD-0180, MD-0183
- Forms: FM-0018, FM-0019, FM-0023, FM-0025, FM-0039, FM-0080, FM-0083, FM-0112, FM-0117, FM-0122, FM-0124, FM-0125, FM-0128, FM-0131, FM-0132, FM-0136, FM-0139, FM-0171, FM-0197
- Tables: TBL-0007, TBL-0015, TBL-0016, TBL-0022, TBL-0024, TBL-0025, TBL-0026, TBL-0045, TBL-0057, TBL-0058, TBL-0060, TBL-0062, TBL-0064, TBL-0065, TBL-0067, TBL-0070, TBL-0075, TBL-0105, TBL-0110, TBL-0141, TBL-0147, TBL-0154, TBL-0155, TBL-0156, TBL-0157, TBL-0158, TBL-0161, TBL-0162, TBL-0167, TBL-0168, TBL-0169, TBL-0174, TBL-0175, TBL-0177, TBL-0178, TBL-0196, TBL-0223, TBL-0224, TBL-0225, TBL-0226 … (+10 more in scope CSV)

High-severity rows (do these first): TBL-0224 ProductionReportsPage (13 columns)

## Dashboards and reports in this phase (81; full rows in `bi-reports.csv`)

Build each with the BI components from P01 (`KpiCard`, `PeriodCompare`, `FilterBar` + `SavedViews`, `ReportHeader`, `DrillPopover`, `StatementTable`, `AgingBar`, `StatusBoard`, `ExportMenu`, `PrintLayout`, `RotateHint`, BI states). Spec: `visual-reference/design-system/BI-AND-REPORTS.md`. Remove the "Run Report" gate in Simple mode (run on open with the defaults in the mockup). Every underlined number opens `DrillPopover` down to the document (Guided transaction layout). Keep today's API calls and export functions.

| Route | Path | BI template | Design | Filters today | Export/print today | Run Report today |
|---|---|---|---|---|---|---|
| RT-0006 | `/app/after-sales/register-repair/status` | BI-ST | A84 | customer/supplier; date range; search; status | none in code | no |
| RT-0013 | `/app/after-sales/repair-orders/status` | BI-ST | A67 A84 | search; status | none in code | no |
| RT-0014 | `/app/after-sales/repair-orders/status/print` | BI-PR | A89 | customer/supplier; date range; item; location; status | window.print | no |
| RT-0027 | `/app/buying/reports` | BI-H | A29 A81 | status | none in code | no |
| RT-0028 | `/app/buying/reports/payable-status` | BI-ST | A74 |  | Print/CSV/Excel/PDF (GridExportButtons) | no |
| RT-0029 | `/app/buying/reports/pre-invoicing` | BI-ST | A81 | as-of date; date range; month; search | API CSV export | no |
| RT-0030 | `/app/buying/reports/purchase-status` | BI-ST | A81 | search; status | none in code | no |
| RT-0047 | `/app/crm/dashboard` | BI-D | A25 A62 A82 |  | none in code | no |
| RT-0050 | `/app/crm/leads/dashboard` | BI-D | A25 A62 A82 | aging bucket; status | none in code | no |
| RT-0054 | `/app/crm/reports/conversion` | BI-AN | A62 A82 | date range; search | none in code | no |
| RT-0055 | `/app/crm/reports/customer-quotations` | BI-AN | A82 | item; search | none in code | no |
| RT-0056 | `/app/crm/reports/expired-quotations` | BI-AN | A82 | date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0057 | `/app/crm/reports/item-demand` | BI-AN | A82 | date range; search | none in code | no |
| RT-0058 | `/app/crm/reports/low-stock` | BI-SN | A78 | search | none in code | no |
| RT-0080 | `/app/finance/acct-i/financial-insights` | BI-D | A68 | account; compare period; date range; month; search; status;  | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0084 | `/app/finance/acct-i/reports/balance-sheet` | BI-FS | A69 | date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0085 | `/app/finance/acct-i/reports/cash-book` | BI-LG | A70 A71 | date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0086 | `/app/finance/acct-i/reports/cash-flow-statement` | BI-FS | A70 | date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0087 | `/app/finance/acct-i/reports/fund-statement` | BI-FS | A70 | date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0088 | `/app/finance/acct-i/reports/general-ledger` | BI-LG | A71 | date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0090 | `/app/finance/acct-i/reports/trial-balance` | BI-FS | A72 | date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0101 | `/app/finance/budgets` | BI-AN | A22 A75 | fiscal year; search; status; year | none in code | no |
| RT-0102 | `/app/finance/budgets/:id` | BI-AN | A75 | account; fiscal year; month; status | none in code | no |
| RT-0118 | `/app/finance/reports/acct-inventory-reconciliation` | BI-AN | BI-AN | date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0119 | `/app/finance/reports/ap-aging` | BI-AG | A74 | aging bucket; as-of date; date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0120 | `/app/finance/reports/ap-aging-details` | BI-AG | A74 | date range (ReportPageLayout) | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0121 | `/app/finance/reports/ap-by-vendor` | BI-AN | A74 | search | Print/CSV/Excel/PDF (GridExportButtons) | no |
| RT-0122 | `/app/finance/reports/ar-aging` | BI-AG | A73 | aging bucket; as-of date; date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0123 | `/app/finance/reports/ar-aging-details` | BI-AG | A73 | date range (ReportPageLayout) | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0124 | `/app/finance/reports/ar-ap-status` | BI-SN | A76 | as-of date; search; status | Print/CSV/Excel/PDF (GridExportButtons) | no |
| RT-0125 | `/app/finance/reports/ar-by-customer` | BI-AN | A73 | search | Print/CSV/Excel/PDF (GridExportButtons) | no |
| RT-0127 | `/app/finance/reports/budget-vs-actual` | BI-AN | A75 | account; fiscal year; search; status | Print/CSV/Excel/PDF (GridExportButtons) | no |
| RT-0128 | `/app/finance/reports/customer-vendor-book-ap` | BI-LG | A76 |  | Print/CSV/Excel/PDF (GridExportButtons) | no |
| RT-0129 | `/app/finance/reports/customer-vendor-book-ar` | BI-LG | A76 |  | Print/CSV/Excel/PDF (GridExportButtons) | no |
| RT-0130 | `/app/finance/reports/customer-vendor-book-ii-ap` | BI-LG | A76 | customer/supplier; date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0131 | `/app/finance/reports/customer-vendor-book-ii-ar` | BI-LG | A76 | customer/supplier; date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0133 | `/app/finance/reports/official-receipt-status` | BI-ST | A77 | search | none in code | no |
| RT-0135 | `/app/finance/reports/receipt-status` | BI-ST | A77 | search | none in code | no |
| RT-0136 | `/app/finance/reports/supplier-payment-status` | BI-ST | A77 | status | none in code | no |
| RT-0184 | `/app/hr/government-reports` | BI-GOV | A83 | month; search; year | none in code | no |
| RT-0195 | `/app/hr/reports` | BI-H | A29 A83 | search; status | none in code | no |
| RT-0218 | `/app/inventory/reports/inv-book` | BI-LG | A79 | date range; item; location; search; status | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0219 | `/app/inventory/reports/inventory-status` | BI-SN | A78 | branch; item; location; search; status; date range (ReportPa | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0220 | `/app/inventory/reports/on-hand` | BI-SN | A19 A78 | as-of date; search; date range (ReportPageLayout) | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0221 | `/app/inventory/reports/stock-ageing` | BI-AG | A78 | aging bucket; search; date range (ReportPageLayout) | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0222 | `/app/inventory/reports/stock-balance` | BI-SN | A19 A78 | search; date range (ReportPageLayout) | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0223 | `/app/inventory/reports/stock-ledger` | BI-LG | A79 | date range; item; location; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0234 | `/app/inventory/serial-lot/reports/balance` | BI-SN | A79 | as-of date; search; status | none in code | no |
| RT-0235 | `/app/inventory/serial-lot/reports/book` | BI-LG | A79 | date range; item; location; search | none in code | no |
| RT-0236 | `/app/inventory/serial-lot/reports/lot-book` | BI-LG | A79 | date range; item; location; search | none in code | no |
| RT-0237 | `/app/inventory/serial-lot/reports/reconciliation` | BI-SN | A79 | search | none in code | no |
| RT-0238 | `/app/inventory/serial-lot/reports/status` | BI-SN | A79 | date range; search; status | none in code | no |
| RT-0246 | `/app/inventory/stock-movements` | BI-LG | A19 A79 | date range; item; location; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0256 | `/app/okr/dashboard` | BI-D | A85 |  | none in code | no |
| RT-0261 | `/app/operations/dashboard` | BI-D | A75 A86 |  | none in code | no |
| RT-0298 | `/app/production/reports` | BI-AN | A66 A84 | date range; search; status | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0312 | `/app/purchase-order/reports/items-to-receive` | BI-ST | A14 A81 | date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0313 | `/app/purchase-order/reports/po-analysis` | BI-AN | A81 | date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0328 | `/app/purchase-request/purchase-requests/status/print` | BI-PR | A89 | customer/supplier; date range; item; location; status | window.print | no |
| RT-0365 | `/app/quotation/quotations/status/print` | BI-PR | A89 | customer/supplier; date range; item; location; status | window.print | no |
| RT-0372 | `/app/reports/saved-views` | BI-SV | A29 A90 | date range | API CSV export | no |
| RT-0378 | `/app/sales-order/reports` | BI-H | A29 A80 | status | none in code | no |
| RT-0379 | `/app/sales-order/reports/fulfillment-progress` | BI-ST | A80 | as-of date; date range; search; status | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0380 | `/app/sales-order/reports/pending-shipment` | BI-ST | A80 | date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0381 | `/app/sales-order/reports/shipment-status` | BI-ST | A80 | date range; search; status | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0382 | `/app/sales-order/reports/shipping-order-status` | BI-ST | A80 | date range; search; status | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0383 | `/app/sales-order/reports/so-analysis` | BI-AN | A80 | date range; search | Print/CSV/Excel/PDF (GridExportButtons v | yes |
| RT-0391 | `/app/sales-order/sales-orders/status/print` | BI-PR | A89 | customer/supplier; date range; item; location; status | window.print | no |
| RT-0399 | `/app/sales/collective-invoicing/status` | BI-ST | BI-ST |  | none in code | no |
| RT-0400 | `/app/sales/collective-invoicing/status/print` | BI-PR | A89 | date range; status | window.print | no |
| RT-0405 | `/app/sales/reports/ar-by-customer` | BI-AN | A73 |  | Print/CSV/Excel/PDF (GridExportButtons) | no |
| RT-0406 | `/app/sales/reports/customer-credit-balance` | BI-SN | BI-SN | customer/supplier | none in code | no |
| RT-0407 | `/app/sales/reports/discount-status` | BI-ST | BI-ST |  | API CSV export | no |
| RT-0408 | `/app/sales/reports/discount-status/print` | BI-PR | A89 | date range; status | API CSV export; window.print | no |
| RT-0409 | `/app/sales/reports/official-receipt-status` | BI-ST | A77 |  | none in code | no |
| RT-0410 | `/app/sales/reports/print-slips` | BI-PR | A89 |  | none in code | no |
| RT-0411 | `/app/sales/reports/print-slips/print` | BI-PR | A89 | customer/supplier; date range; item; location; status | window.print | no |
| RT-0412 | `/app/sales/reports/si-receipt-status` | BI-ST | A09 A77 |  | none in code | no |
| RT-0428 | `/app/selling/reports/receivable-status` | BI-ST | A73 |  | Print/CSV/Excel/PDF (GridExportButtons) | no |
| RT-0439 | `/app/services/reports` | BI-AN | A84 | customer/supplier; employee; location; search; status | none in code | no |
| RT-0450 | `/app/sop/dashboard` | BI-D | A86 | status | none in code | no |

## Files you will touch (most rows first; confirm with `git grep` before editing)

- `web/src/modules/production/ProductionReportsPage.tsx` (7 rows)
- `web/src/modules/company-budget/BudgetListPage.tsx` (5 rows)
- `web/src/modules/finance/reports/ArApStatusReportPage.tsx` (5 rows)
- `web/src/modules/hr/HrReportsPage.tsx` (5 rows)
- `web/src/modules/inventory/serial-lot/SerialBookReportPage.tsx` (5 rows)
- `web/src/modules/inventory/serial-lot/LotBookReportPage.tsx` (5 rows)
- `web/src/modules/inventory/serial-lot/SerialReconciliationReportPage.tsx` (5 rows)
- `web/src/modules/inventory/serial-lot/SerialStatusReportPage.tsx` (5 rows)
- `web/src/modules/inventory/after-sales/RegisterRepairStatusPage.tsx` (4 rows)
- `web/src/modules/company-budget/BudgetDetailPage.tsx` (4 rows)
- `web/src/modules/hr/GovernmentReportsPage.tsx` (4 rows)
- `web/src/modules/inventory/serial-lot/SerialBalanceReportPage.tsx` (4 rows)
- `web/src/modules/inventory/StockMovementsPage.tsx` (4 rows)
- `web/src/modules/crm/reports/ConversionFunnelReportPage.tsx` (3 rows)

## Do

0. **Do not modify sidebar/header/nav components.** Any change under the protected paths fails `node scripts/check-nav-unchanged.mjs`. Pages render under the existing header (its title, breadcrumb and feature tabs / module sub-nav) and next to the existing sidebar; do not add a second page `h1`, bottom tabs or a module switcher. On phones the existing drawer is the navigation.
1. Read each scope row. For every route: rebuild the Simple-mode view with library components only (`web/src/ui/`), using the template named in the `template` column. The Simple-mode view shows **only when the master Simple-view switch is ON** (`simpleViewEnabled()` from `web/src/shared/uiMode.ts`); with the switch OFF (default for every user) today's screen renders exactly as today. No per-page Simple/Full toggle.
2. Tables: default to the 5–6 columns shown in the mockup; move the rest into the Columns picker; one search + at most 2 filter chips; bulk actions appear only after selecting rows; `<CardList>` under 768 px.
3. Forms: up to 6 must-have fields first; everything else in "More details" (`<Disclosure>`); labels and help text from `visual-reference/design-system/GLOSSARY.md`; required fields marked, optional ones say "(optional)"; error summary at top + inline field errors.
4. Modals: replace any `fixed inset-0` overlay or `confirm()` in these files with `<Modal>`, `<Drawer>`, `<BottomSheet>` or `<ConfirmDialog>`.
5. Documents: every document view uses the Guided transaction layout (`visual-reference/design-system/GUIDED-TRANSACTION.md`): plain status pill + `<LifecycleStatus>`, `<DocumentChain>` with links to the documents before and after, ONE `<NextAction>` bar, `<PostingPreview>` (what happens to stock and books), `<RelatedDocs>` and `<ActivityLog>`. Module home (hub) screens use `<ModuleHub>`.
6. Every screen implements the state set: loading skeleton, first-use empty vs no-results, field/form/page error, offline, read-only, permission-denied, long content, sample-data badge.
7. Do not change API calls, permissions, numbering, posting or any business logic. UI only.

## Tests

- Nav unchanged: `node scripts/check-nav-unchanged.mjs` passes and `web/e2e/uiux/p02-nav-baseline.spec.ts` (sidebar + header screenshots, content masked, `maxDiffPixels: 0`) passes at 1440, 1100 and 390.
- Master switch (owner, 10 Dec 2026): with the master switch OFF (default for every user, incl. new users and the demo persona) every screen in scope renders exactly as today — compare with the "before" screenshots (content, `maxDiffPixels: 0`); no Simple-only element (answer sentence, KPI row, question cards, "More details" wrappers, Simple labels) is present; no per-page Simple/Full toggle. Repeat the mockup checks with the switch ON (set `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` = "1" in the test browser). API calls and permissions are identical in both modes. Checks M1–M6: `master-switch/MASTER-SWITCH.md`.
- Playwright `web/e2e/uiux/p19-bi-reports.spec.ts`: for each mockup above, open the route with the master Simple-view switch ON (and again with it OFF = today) with the existing e2e fixtures at 1440×900 and 390×844, assert the headings, button labels and column headers shown in the mockup, and record `toHaveScreenshot` baselines (`maxDiffPixelRatio: 0.02`) so later phases cannot drift.
- Mockup comparison: `node web/scripts/mockup-compare.mjs <your 1440 shot> visual-reference/after/<A-ID>-<slug>-desktop.png` (and the 390 pair). It writes a side-by-side and a diff % to `web/e2e/uiux/compare/`. Data differs from the mockup, so the % is a guide (investigate if above 30%); the owner judges layout and wording in the Stop-and-verify gate.
- Per-state screenshots for at least one list and one form in scope: empty first-use, no results, error, offline (route abort), permission denied, loading.
- Full mode regression: `npm run test:e2e:routes:full` passes for every route in scope with `VITE_SIMPLE_UI=0`.
- `node scripts/check-ui-rules.mjs` (from P01) reports zero violations in touched files.
- Update `docs/uiux/coverage.csv`: set `status` (done / full-mode-only / n-a with reason) and `pr` for every scope row.

## Stop and verify

Owner opens each target route on a phone and a laptop in Simple mode, compares with `visual-reference/before-after/` for A68 A69 A70 A71 A72 A73 A74 A75 A76 A77 A78 A79 A80 A81 A82 A83 A84 A85 A86 A87 A88 A89 A90, and confirms the wording. Do not start the next phase until this is merged.

## Rollback

Simple mode is behind `VITE_SIMPLE_UI` and the per-user switch; turning it off restores today's screens. Revert the PR if Full mode changed.