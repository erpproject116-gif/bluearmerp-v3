# P07 — Buying: request, quotes, order, receive, bill, returns, expenses

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** Do not modify sidebar/header/nav components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign only the content area inside `<main>`. Mockups that show a different sidebar, top bar or bottom tabs are content references only; the code keeps the existing nav. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Paste after the master prompt. Previous phase gate must be green. Scope file: `scope/P07-scope.csv` (104 inventory rows: 24 route, 22 modal, 18 form, 23 table, 13 tab, 4 flow).

## Target screens (match layout, words and states; not every pixel)

| Mockup | Template | Before (rendered from code) | After |
|---|---|---|---|
| A64 Buying hub | Hub | `visual-reference/before-after/A64-buy-hub-desktop.png` | `visual-reference/after/A64-buy-hub-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A64-buy-hub.html` |
| A42 Request to buy (purchase request) with approval | GT | `visual-reference/before-after/A42-purchase-request-desktop.png` | `visual-reference/after/A42-purchase-request-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A42-purchase-request.html` |
| A43 Ask suppliers for prices (RFQ) and compare supplier quotes | GT | `visual-reference/before-after/A43-rfq-compare-desktop.png` | `visual-reference/after/A43-rfq-compare-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A43-rfq-compare.html` |
| A14 Orders to suppliers (PO list) | T2 | `visual-reference/before-after/A14-purchase-orders-desktop.png` | `visual-reference/after/A14-purchase-orders-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A14-purchase-orders.html` |
| A15 Guided flow: request → order → receive → bill → pay | T5 | `visual-reference/before-after/A15-flow-po-receive-desktop.png` | `visual-reference/after/A15-flow-po-receive-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A15-flow-po-receive.html` |
| A16 Supplier bills + pay supplier | T2 | `visual-reference/before-after/A16-supplier-bills-desktop.png` | `visual-reference/after/A16-supplier-bills-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A16-supplier-bills.html` |
| A44 Return to supplier + supplier credit (debit memo) | GT | `visual-reference/before-after/A44-purchase-return-desktop.png` | `visual-reference/after/A44-purchase-return-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A44-purchase-return.html` |
| A51 Expense / reimbursement with approval and payment | GT | `visual-reference/before-after/A51-expense-claim-desktop.png` | `visual-reference/after/A51-expense-claim-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A51-expense-claim.html` |

## Inventory IDs in scope

- Routes: RT-0025, RT-0026, RT-0032, RT-0076, RT-0303, RT-0304, RT-0306, RT-0311, RT-0314, RT-0315, RT-0320, RT-0323, RT-0325, RT-0327, RT-0330, RT-0331, RT-0332, RT-0335, RT-0336, RT-0337, RT-0338, RT-0350, RT-0352, RT-0373
- Tabs: TB-0183, TB-0184, TB-0210, TB-0211, TB-0212, TB-0213, TB-0214, TB-0215, TB-0216, TB-0217, TB-0218, TB-0219, TB-0220
- Modals: MD-0005, MD-0006, MD-0007, MD-0008, MD-0009, MD-0010, MD-0234, MD-0235, MD-0236, MD-0237, MD-0238, MD-0239, MD-0240, MD-0241, MD-0242, MD-0243, MD-0244, MD-0245, MD-0247, MD-0248, MD-0249, MD-0250
- Forms: FM-0007, FM-0008, FM-0009, FM-0010, FM-0011, FM-0173, FM-0174, FM-0175, FM-0176, FM-0177, FM-0178, FM-0179, FM-0180, FM-0182, FM-0183, FM-0184, FM-0185, FM-0186
- Tables: TBL-0004, TBL-0005, TBL-0006, TBL-0008, TBL-0009, TBL-0231, TBL-0233, TBL-0234, TBL-0235, TBL-0236, TBL-0237, TBL-0238, TBL-0239, TBL-0240, TBL-0241, TBL-0242, TBL-0243, TBL-0245, TBL-0246, TBL-0248, TBL-0249, TBL-0250, TBL-0251
- Flows: FL-05 Purchase request → PO → receive → supplier bill → payment voucher (RT-0323 RT-0306 RT-0332 RT-0113); FL-13 Ask suppliers for prices (RFQ) → supplier quotes → order to supplier (RT-0314 RT-0315 RT-0373 RT-0306 RT-0308 RT-0310 RT-0322); FL-14 Return to supplier → supplier credit (debit memo) → applied to bill (RT-0311 RT-0032 RT-0352); FL-27 Receive delivery → quality check → non-conformance → corrective action (RT-0304 RT-0321 RT-0250 RT-0357 RT-0356 RT-0355)

High-severity rows (do these first): TBL-0233 PurchaseOrderStatusReport (15 columns), TBL-0249 PurchaseRequestListPage (13 columns), TBL-0250 PurchaseRequestStatusReport (16 columns)

## Transactions in this phase (8; full rows in `transactions.csv`)

Build every one with the Guided transaction components from P01 (`<LifecycleStatus>`, `<DocumentChain>`, `<NextAction>`, `<RelatedDocs>`, `<PostingPreview>`, `<ActivityLog>`). "template" rows reuse the named design; the gap row needs the owner to confirm the document exists before any UI.

| TX | Transaction | Lifecycle (from code) | Approval | Posting effect | Design |
|---|---|---|---|---|---|
| TX-022 | Request to buy | unconfirmed → e_approval → confirmed → in_progress → completed; send unsent/sent | Yes (/submit-for-approval, /approve, pr_approvals) | None | A42 (individual) |
| TX-023 | Ask suppliers for prices (RFQ) | draft → sent → closed (or cancelled) | No | None | A43 (individual) |
| TX-024 | Supplier quote | draft → received → accepted / rejected | No | None | A43 (individual) |
| TX-025 | Order to supplier | draft → e_approval → confirmed → partially_received → received (or cancelled) | Yes (e_approval; amount threshold policies) | None until receipt | A14 A15 (individual) |
| TX-026 | Receive delivery | draft → posted (or cancelled); inspection pending/held/released | No (QC hold optional) | Dr Inventory / Cr GRNI (goodsreceipt/post_tx.go); reverse allowed | A15 (individual) |
| TX-027 | Supplier bill | unconfirmed → e_approval → completed (posted); void | Yes (/submit, /approve) | Dr GRNI or Expense + Input VAT / Cr Payable (purchase_invoice.go, bill_receive.go) | A16 (individual) |
| TX-029 | Return to supplier | draft → submitted (or cancelled) | No (submit) | Stock out back to supplier; creates vendor credit | A44 (individual) |
| TX-030 | Supplier credit (debit memo) | draft → open (posted) → applied / refunded (or cancelled) | No | Dr Payable / Cr Inventory or Expense + Input VAT (credit_vendor_journals.go) | A44 (individual) |

## Dashboards and reports in this phase (1; full rows in `bi-reports.csv`)

Build each with the BI components from P01 (`KpiCard`, `PeriodCompare`, `FilterBar` + `SavedViews`, `ReportHeader`, `DrillPopover`, `StatementTable`, `AgingBar`, `StatusBoard`, `ExportMenu`, `PrintLayout`, `RotateHint`, BI states). Spec: `visual-reference/design-system/BI-AND-REPORTS.md`. Remove the "Run Report" gate in Simple mode (run on open with the defaults in the mockup). Every underlined number opens `DrillPopover` down to the document (Guided transaction layout). Keep today's API calls and export functions.

| Route | Path | BI template | Design | Filters today | Export/print today | Run Report today |
|---|---|---|---|---|---|---|
| RT-0327 | `/app/purchase-request/purchase-requests/status` | BI-ST | A42 | search; status | none in code | no |

## Files you will touch (most rows first; confirm with `git grep` before editing)

- `web/src/modules/purchase-request/purchase-order/PurchaseOrderListPage.tsx` (11 rows)
- `web/src/modules/buying/vendor-credits/VendorCreditsPage.tsx` (7 rows)
- `web/src/modules/buying/expenses/ExpensesPage.tsx` (6 rows)
- `web/src/modules/purchase-request/goods-receipt/GoodsReceiptListPage.tsx` (6 rows)
- `web/src/modules/purchase-request/purchase-order/PurchaseReturnsPage.tsx` (5 rows)
- `web/src/modules/purchase-request/purchase-order/RfqListPage.tsx` (5 rows)
- `web/src/modules/purchase-request/purchase-order/RfqDetailPage.tsx` (4 rows)
- `web/src/modules/purchase-request/purchase-request/PurchaseRequestListPage.tsx` (4 rows)
- `web/src/modules/buying/recurring-expenses/RecurringExpensesPage.tsx` (4 rows)
- `web/src/modules/finance/supplier-invoices/SupplierInvoiceNewPage.tsx` (3 rows)
- `web/src/modules/buying/reports/PurchasePreInvoicingPage.tsx` (3 rows)
- `web/src/modules/purchase-request/purchase-order/PurchaseOrderModal.tsx` (3 rows)
- `web/src/modules/purchase-request/purchase-order/PurchaseRequestLinePickerModal.tsx` (3 rows)
- `web/src/modules/purchase-request/purchase-order/SupplierQuotationLinePickerModal.tsx` (3 rows)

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
- Playwright `web/e2e/uiux/p07-buying.spec.ts`: for each mockup above, open the route with the master Simple-view switch ON (and again with it OFF = today) with the existing e2e fixtures at 1440×900 and 390×844, assert the headings, button labels and column headers shown in the mockup, and record `toHaveScreenshot` baselines (`maxDiffPixelRatio: 0.02`) so later phases cannot drift.
- Mockup comparison: `node web/scripts/mockup-compare.mjs <your 1440 shot> visual-reference/after/<A-ID>-<slug>-desktop.png` (and the 390 pair). It writes a side-by-side and a diff % to `web/e2e/uiux/compare/`. Data differs from the mockup, so the % is a guide (investigate if above 30%); the owner judges layout and wording in the Stop-and-verify gate.
- Per-state screenshots for at least one list and one form in scope: empty first-use, no results, error, offline (route abort), permission denied, loading.
- Full mode regression: `npm run test:e2e:routes:full` passes for every route in scope with `VITE_SIMPLE_UI=0`.
- `node scripts/check-ui-rules.mjs` (from P01) reports zero violations in touched files.
- Update `docs/uiux/coverage.csv`: set `status` (done / full-mode-only / n-a with reason) and `pr` for every scope row.

## Stop and verify

Owner opens each target route on a phone and a laptop in Simple mode, compares with `visual-reference/before-after/` for A64 A42 A43 A14 A15 A16 A44 A51, and confirms the wording. Do not start the next phase until this is merged.

## Rollback

Simple mode is behind `VITE_SIMPLE_UI` and the per-user switch; turning it off restores today's screens. Revert the PR if Full mode changed.