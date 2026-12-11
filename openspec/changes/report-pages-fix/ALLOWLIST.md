# Report pages fix — exact file allowlist

<!-- nav-keep-as-is -->
> **Do not modify sidebar/header/nav components.** Everything in §E is protected; the existing sidebar and header stay exactly as they are. Only report content inside `<main>` changes.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.

Generated from code (box copies of **5915f92b** and **cdd8234f**, identical for every path below; laptop offline on 10 Dec 2026, so RP0 re-checks the latest commit). Every path was confirmed to exist. Anything not listed is **read-only** for this change.

## A. Report page components you may edit (119 files, 87 report screens)

Presentation only: layout, wording, states, CSS classes, wiring to the new `shared/reports/bi/` parts. Keep every existing fetch call, query parameter, permission check, export function and route.

- `web/src/modules/inventory/after-sales/RegisterRepairStatusPage.tsx` — RT-0006
- `web/src/modules/inventory/after-sales/RepairOrderStatusPage.tsx` — RT-0013
- `web/src/modules/inventory/after-sales/RepairOrderStatusReport.tsx` — RT-0013
- `web/src/modules/inventory/after-sales/RepairOrderStatusPrintPage.tsx` — RT-0014
- `web/src/modules/buying/reports/BuyingReportsHubPage.tsx` — RT-0027
- `web/src/modules/buying/reports/PurchaseStatusPage.tsx` — RT-0027, RT-0030
- `web/src/modules/buying/reports/PayableStatusReportPage.tsx` — RT-0028
- `web/src/modules/finance/reports/ArApAsOfReportView.tsx` — RT-0028, RT-0428
- `web/src/modules/buying/reports/PurchasePreInvoicingPage.tsx` — RT-0029
- `web/src/modules/buying/reports/PurchaseStatusFilter.tsx` — RT-0030
- `web/src/modules/crm/CrmDashboardPage.tsx` — RT-0047
- `web/src/modules/crm/CrmLeadsDashboardPage.tsx` — RT-0050
- `web/src/modules/crm/reports/ConversionFunnelReportPage.tsx` — RT-0054
- `web/src/modules/crm/reports/CustomerQuotationsReportPage.tsx` — RT-0055
- `web/src/modules/crm/reports/CustomerQuotationsFilter.tsx` — RT-0055
- `web/src/modules/crm/reports/CustomerQuotationsReport.tsx` — RT-0055
- `web/src/modules/crm/reports/customerQuotationsFilters.ts` — RT-0055
- `web/src/modules/crm/reports/ExpiredQuotationsReportPage.tsx` — RT-0056
- `web/src/modules/crm/reports/ItemDemandReportPage.tsx` — RT-0057
- `web/src/modules/crm/reports/LowStockReportPage.tsx` — RT-0058
- `web/src/modules/dashboard/SiteMapPage.tsx` — RT-0068
- `web/src/modules/finance/insights/FinancialInsightsPage.tsx` — RT-0080
- `web/src/modules/finance/insights/InsightsMonthChart.tsx` — RT-0080
- `web/src/modules/finance/reports/BalanceSheetReportPage.tsx` — RT-0084
- `web/src/modules/finance/reports/CashBookReportPage.tsx` — RT-0085, RT-0087
- `web/src/modules/finance/reports/CashFlowStatementPage.tsx` — RT-0086
- `web/src/modules/finance/reports/GeneralLedgerReportPage.tsx` — RT-0088
- `web/src/modules/finance/reports/ProfitAndLossReportPage.tsx` — RT-0089
- `web/src/modules/finance/reports/TrialBalanceReportPage.tsx` — RT-0090
- `web/src/modules/finance/reports/FinanceReportsHubPage.tsx` — RT-0117
- `web/src/modules/finance/reports/AcctInventoryReconciliationPage.tsx` — RT-0118
- `web/src/modules/finance/reports/ApAgingReportPage.tsx` — RT-0119, RT-0120
- `web/src/modules/finance/reports/ApAgingDetailsPage.tsx` — RT-0120
- `web/src/modules/finance/reports/ApByVendorPage.tsx` — RT-0121
- `web/src/modules/finance/reports/ApByVendorFilter.tsx` — RT-0121
- `web/src/modules/finance/reports/ApByVendorReport.tsx` — RT-0121
- `web/src/modules/finance/reports/apByVendorFilters.ts` — RT-0121
- `web/src/modules/finance/reports/ArAgingReportPage.tsx` — RT-0122, RT-0123
- `web/src/modules/finance/reports/ArAgingDetailsPage.tsx` — RT-0123
- `web/src/modules/finance/reports/ArApStatusReportPage.tsx` — RT-0124
- `web/src/modules/finance/reports/ArByCustomerPage.tsx` — RT-0125
- `web/src/modules/finance/reports/ArByCustomerFilter.tsx` — RT-0125, RT-0405
- `web/src/modules/finance/reports/ArByCustomerReport.tsx` — RT-0125, RT-0405
- `web/src/modules/finance/reports/arByCustomerFilters.ts` — RT-0125, RT-0405
- `web/src/modules/finance/reports/BudgetVsActualReportPage.tsx` — RT-0127
- `web/src/modules/finance/reports/CustomerVendorBookApPage.tsx` — RT-0128
- `web/src/modules/finance/reports/CustomerVendorBookPage.tsx` — RT-0128, RT-0129
- `web/src/modules/finance/reports/CustomerVendorBookArPage.tsx` — RT-0129
- `web/src/modules/finance/reports/CustomerVendorBookIIPage.tsx` — RT-0130, RT-0131
- `web/src/modules/finance/reports/OfficialReceiptStatusPage.tsx` — RT-0133
- `web/src/modules/finance/reports/OfficialReceiptStatusFilter.tsx` — RT-0133, RT-0409
- `web/src/modules/finance/reports/OfficialReceiptStatusReport.tsx` — RT-0133, RT-0409
- `web/src/modules/finance/reports/officialReceiptStatusFilters.ts` — RT-0133, RT-0409
- `web/src/modules/finance/reports/officialReceiptStatusTemplate.ts` — RT-0133
- `web/src/modules/finance/reports/ReceiptStatusPage.tsx` — RT-0135
- `web/src/modules/finance/reports/ReceiptStatusFilter.tsx` — RT-0135, RT-0412
- `web/src/modules/finance/reports/ReceiptStatusReport.tsx` — RT-0135, RT-0412
- `web/src/modules/finance/reports/receiptStatusFilters.ts` — RT-0135, RT-0412
- `web/src/modules/finance/reports/SupplierPaymentStatusPage.tsx` — RT-0136
- `web/src/modules/hr/GovernmentReportsPage.tsx` — RT-0184
- `web/src/modules/hr/HrReportsPage.tsx` — RT-0195
- `web/src/modules/inventory/reports/InvBookReportPage.tsx` — RT-0218
- `web/src/modules/inventory/reports/InventoryStatusReportPage.tsx` — RT-0219
- `web/src/modules/inventory/reports/FindStockUnitsModal.tsx` — RT-0219
- `web/src/modules/inventory/reports/buildBranchCols.ts` — RT-0219
- `web/src/modules/inventory/reports/OnHandReportPage.tsx` — RT-0220
- `web/src/modules/inventory/reports/StockAgeingReportPage.tsx` — RT-0221
- `web/src/modules/inventory/reports/StockBalanceReportPage.tsx` — RT-0222
- `web/src/modules/inventory/reports/StockLedgerReportPage.tsx` — RT-0223
- `web/src/modules/inventory/serial-lot/SerialBalanceReportPage.tsx` — RT-0234
- `web/src/modules/inventory/serial-lot/SerialBookReportPage.tsx` — RT-0235
- `web/src/modules/inventory/serial-lot/LotBookReportPage.tsx` — RT-0236
- `web/src/modules/inventory/serial-lot/SerialReconciliationReportPage.tsx` — RT-0237
- `web/src/modules/inventory/serial-lot/SerialStatusReportPage.tsx` — RT-0238
- `web/src/modules/inventory/StockMovementsPage.tsx` — RT-0246
- `web/src/modules/okr/OkrDashboardPage.tsx` — RT-0256
- `web/src/modules/operations/OperationsDashboardPage.tsx` — RT-0261
- `web/src/modules/platform/PlatformAnalyticsPage.tsx` — RT-0269
- `web/src/modules/platform/PlatformCustomerAnalyticsPage.tsx` — RT-0273
- `web/src/modules/production/ProductionReportsPage.tsx` — RT-0298
- `web/src/modules/purchase-order/reports/ItemsToReceiveReportPage.tsx` — RT-0312
- `web/src/modules/purchase-order/reports/POAnalysisReportPage.tsx` — RT-0313
- `web/src/modules/purchase-request/purchase-request/PurchaseRequestStatusPage.tsx` — RT-0327
- `web/src/modules/purchase-request/purchase-request/PurchaseRequestStatusReport.tsx` — RT-0327
- `web/src/modules/purchase-request/purchase-request/PurchaseRequestStatusPrintPage.tsx` — RT-0328
- `web/src/modules/quotation/quotation/QuotationStatusPrintPage.tsx` — RT-0365
- `web/src/modules/reports/ReportsIndexPage.tsx` — RT-0371
- `web/src/modules/reports/ReportsBiDashboard.tsx` — RT-0371
- `web/src/modules/reports/SavedViewsPage.tsx` — RT-0372
- `web/src/modules/sales-order/reports/SalesOrderReportsHubPage.tsx` — RT-0378
- `web/src/modules/sales-order/reports/FulfillmentProgressReportPage.tsx` — RT-0379
- `web/src/modules/sales-order/reports/PendingShipmentPage.tsx` — RT-0380
- `web/src/modules/sales-order/reports/ShipmentStatusPage.tsx` — RT-0381
- `web/src/modules/sales-order/reports/ShippingOrderStatusPage.tsx` — RT-0382
- `web/src/modules/sales-order/reports/SOAnalysisReportPage.tsx` — RT-0383
- `web/src/modules/sales-order/sales-order/SalesOrderStatusPrintPage.tsx` — RT-0391
- `web/src/modules/sales/collective-invoicing/CollectiveInvoiceStatusPage.tsx` — RT-0399
- `web/src/modules/sales/collective-invoicing/CollectiveInvoiceStatusReport.tsx` — RT-0399
- `web/src/modules/sales/collective-invoicing/CollectiveInvoiceStatusPrintPage.tsx` — RT-0400
- `web/src/modules/sales/reports/SalesArByCustomerPage.tsx` — RT-0405
- `web/src/modules/sales/reports/CustomerCreditBalancePage.tsx` — RT-0406
- `web/src/modules/sales/reports/SalesDiscountStatusPage.tsx` — RT-0407
- `web/src/modules/sales/reports/SalesDiscountStatusFilter.tsx` — RT-0407
- `web/src/modules/sales/reports/SalesDiscountStatusReport.tsx` — RT-0407
- `web/src/modules/sales/reports/salesDiscountStatusFilters.ts` — RT-0407, RT-0408
- `web/src/modules/sales/reports/salesDiscountStatusTemplate.ts` — RT-0407, RT-0408
- `web/src/modules/sales/reports/SalesDiscountStatusPrintPage.tsx` — RT-0408
- `web/src/modules/sales/reports/discountStatusColumns.ts` — RT-0408
- `web/src/modules/sales/reports/discountStatusGrouping.ts` — RT-0408
- `web/src/modules/sales/reports/DiscountReportTableRow.tsx` — RT-0408
- `web/src/modules/sales/reports/SalesDiscountStatusGraph.tsx` — RT-0408
- `web/src/modules/sales/reports/SalesOfficialReceiptStatusPage.tsx` — RT-0409
- `web/src/modules/sales/reports/SalesPrintSlipsLauncherPage.tsx` — RT-0410
- `web/src/modules/sales/reports/SalesSlipsPrintPage.tsx` — RT-0411
- `web/src/modules/sales/reports/SalesSiReceiptStatusPage.tsx` — RT-0412
- `web/src/modules/selling/reports/SellingReportsPage.tsx` — RT-0427
- `web/src/modules/selling/reports/ReceivableStatusReportPage.tsx` — RT-0428
- `web/src/modules/services/pages.tsx` — RT-0439 — **edit only inside `export function ServiceReportsPage`**
- `web/src/modules/sop/SopDashboardPage.tsx` — RT-0450

## B. Shared report / chart components you may edit (backward compatible only)

These are also used by non-report screens (statutory books, items, workspace hubs, Home widgets, status reports). Rules: existing props and default output stay **identical**; new behaviour is opt-in through new optional props (e.g. `ReportPageLayout autoRun`, `simple`); a test proves a non-report caller renders unchanged.

- `web/src/shared/reports/ReportPageLayout.tsx`
- `web/src/shared/reports/ReportDatePresets.tsx`
- `web/src/shared/reports/ReportDateRangePicker.tsx`
- `web/src/shared/reports/ReportLoadingOverlay.tsx`
- `web/src/shared/reports/ReportTableStates.tsx`
- `web/src/shared/reports/ReportTypeTabs.tsx`
- `web/src/shared/reports/DeptReportsHub.tsx`
- `web/src/shared/charts/BiChart.tsx`
- `web/src/shared/charts/biChartDefaults.ts`
- `web/src/shared/charts/registerBiCharts.ts`

## C. New files you may create

- web/src/shared/reports/bi/** (new folder: KpiCard, PeriodCompare, ChangeCell, ReportFilterBar, SavedViewPicker, ReportHeader, DrillPopover, DrillNumber, StatementTable, AgingBar, StatusBoard, ExportMenu, PrintLayout, ReportStates, RotateHint, QuestionHub, drillLinks.ts + *.test.tsx). Do NOT create `reportMode.ts`: reports read the master switch from `web/src/shared/uiMode.ts`
- web/src/shared/reports/reports.css (new; every class prefixed `rpt-`, all rules under `.rpt-root`; imported only by files in this allowlist)
- web/e2e/uiux/reports/** (new Playwright specs and screenshot baselines)
- web/e2e/uiux/p02-nav-baseline.spec.ts (+ snapshots under web/e2e/uiux/p02-nav-baseline.spec.ts-snapshots/)
- .cursor/rules/bluearm-report-pages.mdc
- .cursor/rules/bluearm-uiux-simplify.mdc
- web/scripts/check-nav-unchanged.mjs (new; copy of docs/uiux/reports/handoff/report-pages-fix/check-nav-unchanged.mjs)
- web/scripts/check-report-scope.mjs (new; copy of docs/uiux/reports/handoff/report-pages-fix/check-report-scope.mjs)
- docs/uiux/reports/** (new: coverage, before/after notes)
- openspec/changes/report-pages-fix/** (this change)
- web/package.json — ONLY to add the two scripts `"check:nav"` and `"check:report-scope"`; no dependency changes
- web/src/shared/uiMode.ts (new; the ONE master Simple-view switch, per user, default OFF; P02 has not been done — RP1 creates it, never a second mode store)
- web/src/modules/dashboard/SimpleViewMasterSwitch.tsx (new; the master-switch control shown inside the Customize Home panel)

## C2. Master Simple-view switch — host screen (one-line change only)

There is no per-user "My preferences" page in code. The existing per-user preferences panel in the content area is the **Customize Home** panel. Only this one-line addition is allowed:

- `web/src/modules/dashboard/HomeCustomizePanel.tsx` — route `/app/dashboard`; the right-side **Customize Home** panel opened by the **Customize** button in the Home content; reachable by every signed-in user (it edits only that user's own Home layout). Allowed change: add ONE line `<SimpleViewMasterSwitch />` at the end of the panel body. Nothing else in the file changes; the Home widget layout logic stays as-is.

## C3. Master switch backend — server-side per-user storage (owner: switch follows the user across devices, 10 Dec 2026)

Separate, explicitly scoped exception to §E (`api/**`). Only the files below may be added/changed on the API side. Storage: one boolean column on `public.users` (one row per (auth_user_id, tenant_id), `api/migrations/110_multi_tenant_membership.sql:2`), same pattern as `avatar_hidden_from_others` (migration 310). Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md` §Backend.

**New files:**

- api/migrations/354_user_simple_view_enabled.sql (new; `alter table public.users add column if not exists simple_view_enabled boolean not null default false;` with `set local lock_timeout`; number 354 = next after `353_sample_guard_role_grants.sql` in cdd8234f — re-check the latest number in RP0/P02)
- api/migrations/rollback/354_user_simple_view_enabled.down.sql (new; manual rollback script `alter table public.users drop column if exists simple_view_enabled;` — the runner `api/internal/platform/migrate/migrate.go` only runs `api/migrations/*.sql` (non-recursive glob), so a file in `rollback/` is never auto-applied)
- api/internal/platform/uiprefs/routes.go (new; registers `GET /users/me/ui-preferences` and `PATCH /users/me/ui-preferences`)
- api/internal/platform/uiprefs/ui_prefs.go (new; self-only handlers: id + tenant from `auth.FromContext`, strict JSON body with one field)
- api/internal/platform/uiprefs/ui_prefs_test.go (new; self-only, cross-user, cross-tenant, unknown-field, unauthenticated tests)

**Changed files (narrow exception):**

- api/cmd/server/main.go — ONLY one added line `uiprefs.RegisterRoutes(protected, pool)` inside the existing `protected` group (after `branding.RegisterRoutes(protected, pool)`, line 171) plus its import. Nothing else in main.go changes.

**Not allowed:** any other file under `api/**` or `supabase/**`; changing `auth/me.go` to add the field to `/auth/me`; touching user-management update handlers; RLS policy changes (the existing RLS on sample-guarded tables is about sample vs live data, not per-user; per-user isolation here is enforced in the handler by `where id = $1 and tenant_id = $2` from the auth context). Web `App.tsx` stays untouched.

## D. Read-only even though report pages import them

Wrap them from `shared/reports/bi/` if you need a different look; do not edit them.

- `web/src/modules/sales/sales/salesPrint.ts` — shared with invoice/packing-slip printing
- `web/src/modules/pos/PosRegisterSetupPanel.tsx` — POS settings + Home
- `web/src/modules/inventory/StockWorkspacePage.tsx` — Stock hub
- `web/src/modules/inventory/reports/InvBookLedgerModal.tsx` — also used by WorkOrdersPage, StockAdjustmentsPage
- `web/src/modules/sales/sales/SalesStatusReport.tsx` — also used by SalesStatusPage
- `web/src/modules/dashboard/BiReportCard.tsx` — also used by Home widgets and OpsIntelligencePanel
- `web/src/shared/reports/downloadReportCsv.ts`
- `web/src/shared/reports/useModuleReports.ts`
- `web/src/shared/reports/usePurchaseStatusReport.ts`
- `web/src/shared/charts/biExport.ts`
- `web/src/shared/gridExport.tsx`
- `web/src/shared/SpreadsheetGrid.tsx`
- `web/src/shared/api.ts`

## E. Protected — never modify (nav / shell / routes / auth / data)

- `web/src/shell/**`
- `web/src/App.tsx`
- `web/src/routes/**`
- `web/src/branding-shell.css`
- `web/src/theme.css`
- `web/src/theme-dark-compat.css`
- `web/src/index.css`
- `web/src/App.css`
- `web/src/shared/branding/**`
- `web/src/shared/ModuleAccessGate.tsx`
- `web/src/shared/auth-context.tsx`
- `web/src/shared/moduleAccess.ts`
- `web/src/shared/permissionCodes.ts`
- `api/**`
- `supabase/**`

## F. Report routes left out of this change (and why)

- RT-0062 `/app/dashboard` — Home dashboard (P03, not a report page)
- RT-0063 `/app/dashboard/approvals` — Approvals inbox (P03)
- RT-0065 `/app/dashboard/onboarding` — Home onboarding (onboarding plan)
- RT-0067 `/app/dashboard/recent-updates` — Home recent updates (P03)
- RT-0201 `/app/inventory` — Stock workspace hub (P08, not a report page)
- RT-0101 `/app/finance/budgets` — Budget setup list (data entry; P09)
- RT-0102 `/app/finance/budgets/:id` — Budget setup detail (data entry; P09)
- 5 redirects (RT-0066, RT-0126, RT-0134, RT-0137, RT-0479): must keep redirecting to the same target; no screen.
