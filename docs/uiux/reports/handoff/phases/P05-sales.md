# P05 — Sales documents and quote-to-cash

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** Do not modify sidebar/header/nav components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign only the content area inside `<main>`. Mockups that show a different sidebar, top bar or bottom tabs are content references only; the code keeps the existing nav. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Paste after the master prompt. Previous phase gate must be green. Scope file: `scope/P05-scope.csv` (169 inventory rows: 30 route, 49 modal, 42 table, 33 form, 9 tab, 6 flow).

## Target screens (match layout, words and states; not every pixel)

| Mockup | Template | Before (rendered from code) | After |
|---|---|---|---|
| A63 Sales & counter hub | Hub | `visual-reference/before-after/A63-sell-hub-desktop.png` | `visual-reference/after/A63-sell-hub-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A63-sell-hub.html` |
| A38 Price quote (quotation) guided transaction | GT | `visual-reference/before-after/A38-quote-desktop.png` | `visual-reference/after/A38-quote-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A38-quote.html` |
| A39 Customer order (sales order) with release | GT | `visual-reference/before-after/A39-customer-order-desktop.png` | `visual-reference/after/A39-customer-order-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A39-customer-order.html` |
| A40 Delivery receipt guided transaction | GT | `visual-reference/before-after/A40-delivery-desktop.png` | `visual-reference/after/A40-delivery-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A40-delivery.html` |
| A06 Sales invoices list | T2 | `visual-reference/before-after/A06-sales-invoices-desktop.png` | `visual-reference/after/A06-sales-invoices-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A06-sales-invoices.html` |
| A07 New sales invoice (form) | T4 | `visual-reference/before-after/A07-sales-invoice-new-desktop.png` | `visual-reference/after/A07-sales-invoice-new-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A07-sales-invoice-new.html` |
| A08 Sales invoice record + document trail | T3/T5 | `visual-reference/before-after/A08-sales-invoice-record-desktop.png` | `visual-reference/after/A08-sales-invoice-record-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A08-sales-invoice-record.html` |
| A09 Record a payment from a customer (modal) | T4 | `visual-reference/before-after/A09-sales-record-payment-desktop.png` | `visual-reference/after/A09-sales-record-payment-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A09-sales-record-payment.html` |
| A10 Guided flow: quote → order → deliver → bill → paid | T5 | `visual-reference/before-after/A10-flow-quote-to-cash-desktop.png` | `visual-reference/after/A10-flow-quote-to-cash-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A10-flow-quote-to-cash.html` |
| A41 Sales return + credit note guided transaction (FL-04) | GT | `visual-reference/before-after/A41-return-credit-desktop.png` | `visual-reference/after/A41-return-credit-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A41-return-credit.html` |

## Inventory IDs in scope

- Routes: RT-0358, RT-0359, RT-0361, RT-0367, RT-0369, RT-0374, RT-0375, RT-0376, RT-0377, RT-0384, RT-0386, RT-0388, RT-0393, RT-0394, RT-0395, RT-0398, RT-0401, RT-0402, RT-0404, RT-0413, RT-0414, RT-0415, RT-0416, RT-0417, RT-0418, RT-0419, RT-0420, RT-0421, RT-0425, RT-0426
- Tabs: TB-0228, TB-0229, TB-0230, TB-0231, TB-0232, TB-0233, TB-0234, TB-0235, TB-0236
- Modals: MD-0256, MD-0257, MD-0258, MD-0259, MD-0260, MD-0261, MD-0262, MD-0263, MD-0264, MD-0265, MD-0266, MD-0267, MD-0268, MD-0269, MD-0270, MD-0271, MD-0272, MD-0273, MD-0274, MD-0275, MD-0276, MD-0277, MD-0278, MD-0279, MD-0280, MD-0281, MD-0282, MD-0283, MD-0284, MD-0285, MD-0286, MD-0287, MD-0288, MD-0289, MD-0290, MD-0291, MD-0292, MD-0293, MD-0294, MD-0295 … (+9 more in scope CSV)
- Forms: FM-0189, FM-0190, FM-0191, FM-0192, FM-0193, FM-0194, FM-0195, FM-0196, FM-0198, FM-0199, FM-0200, FM-0201, FM-0202, FM-0203, FM-0204, FM-0205, FM-0206, FM-0207, FM-0208, FM-0209, FM-0210, FM-0211, FM-0212, FM-0213, FM-0214, FM-0215, FM-0216, FM-0217, FM-0218, FM-0219, FM-0222, FM-0223, FM-0224
- Tables: TBL-0255, TBL-0256, TBL-0257, TBL-0258, TBL-0259, TBL-0260, TBL-0261, TBL-0262, TBL-0263, TBL-0264, TBL-0270, TBL-0271, TBL-0272, TBL-0273, TBL-0274, TBL-0275, TBL-0276, TBL-0277, TBL-0278, TBL-0279, TBL-0280, TBL-0281, TBL-0282, TBL-0286, TBL-0287, TBL-0289, TBL-0290, TBL-0291, TBL-0293, TBL-0294, TBL-0295, TBL-0296, TBL-0297, TBL-0298, TBL-0299, TBL-0300, TBL-0301, TBL-0302, TBL-0303, TBL-0313 … (+2 more in scope CSV)
- Flows: FL-01 Quote → sales order → delivery → invoice → payment (RT-0359 RT-0384 RT-0376 RT-0414 RT-0108); FL-04 Sales return / credit note (RT-0416 RT-0402); FL-12 Customer order → release → delivery receipt → delivery trip (RT-0384 RT-0386 RT-0387 RT-0390 RT-0388 RT-0376 RT-0377 RT-0395); FL-28 Advance payment (retainer) → applied to invoice (RT-0413 RT-0414 RT-0419 RT-0423 RT-0420 RT-0421); FL-29 Credit note → refund payment voucher (RT-0402 RT-0113 RT-0115 RT-0105 RT-0114); FL-31 Deliveries → collective invoice → payment (RT-0398 RT-0399 RT-0108 RT-0109 RT-0104 RT-0116)

High-severity rows (do these first): TBL-0256 OutstandingQuoteStatusReport (14 columns), TBL-0258 QuotationListPage (16 columns), TBL-0260 QuotationStatusReport (14 columns), TBL-0271 OutstandingSOStatusReport (14 columns), TBL-0272 ReleaseSalesOrderPage (15 columns), TBL-0275 SalesOrderListPage (16 columns), TBL-0276 SalesOrderStatusReport (14 columns), TBL-0296 PreInvoicingStatusReport (15 columns), TBL-0302 SalesListPage (18 columns), TBL-0303 SalesStatusReport (14 columns)

## Transactions in this phase (14; full rows in `transactions.csv`)

Build every one with the Guided transaction components from P01 (`<LifecycleStatus>`, `<DocumentChain>`, `<NextAction>`, `<RelatedDocs>`, `<PostingPreview>`, `<ActivityLog>`). "template" rows reuse the named design; the gap row needs the owner to confirm the document exists before any UI.

| TX | Transaction | Lifecycle (from code) | Approval | Posting effect | Design |
|---|---|---|---|---|---|
| TX-001 | Price quote | unconfirmed → in_progress (partly converted) → completed (fully converted); voucher_status | No (sent to customer by email) | None (no ledger effect) | A38 (individual) |
| TX-002 | Customer order | unconfirmed → e_approval → in_progress → completed; fulfillment none/partial/completed | Yes, when policy requires (e_approval) | Reservation only on release (stock reserved); no GL until invoice | A39 (individual) |
| TX-003 | Order release (pick list) | staged → released | No | Stock reservation; COGS/inventory journal when released stock is invoiced (releases.go pos | A39 (individual) |
| TX-004 | Delivery receipt | draft → posted | No | Stock out (inventory movement) on post | A40 (individual) |
| TX-005 | Shipping order | draft → confirmed → shipped (or cancelled) | No | None (logistics) | T5-GT (template) |
| TX-006 | Delivery trip | planned → in_progress → completed (or cancelled) | No | None | T5-GT (template) |
| TX-007 | Sales invoice | unconfirmed → e_approval → completed (posted journal); void | Yes, when policy requires (/submit-for-approval, /approve) | Dr Receivable / Cr Sales + Output VAT; Dr COGS / Cr Inventory (invoicejournal, sales_stock | A06 A07 A08 (individual) |
| TX-008 | Collective invoice (one bill, many deliveries) | unconfirmed → e_approval → confirmed (or cancelled) | Yes (e_approval) | Receivable consolidated from linked invoices | T5-GT (template) |
| TX-010 | Sales return | draft → submitted (or cancelled) | No (submit) | Stock back in; triggers credit note (sales_return_docs.go) | A41 (individual) |
| TX-011 | Credit note to customer | draft → open (posted) → applied / refunded (or cancelled) | No | Dr Sales returns + Output VAT / Cr Receivable on post; refund creates payment voucher (cre | A41 (individual) |
| TX-012 | Customer debit note (extra charge) | — (uses sales invoice lifecycle) | — | — | GAP (gap) |
| TX-013 | Advance payment / retainer | draft → open (posted) → applied / refunded (or cancelled) | No | Dr Cash / Cr Customer deposits; applied against invoices (retainer_journals.go) | T5-GT (template) |
| TX-014 | Recurring invoice | schedule active → generates sales invoices on due date | No | Each generated invoice posts like a sales invoice | T2 (template) |
| TX-016 | Sales commission | accrued → paid | No | Dr Commission expense / Cr Commission payable (commission_gl.go /post-gl) | T2 (template) |

## Files you will touch (most rows first; confirm with `git grep` before editing)

- `web/src/modules/sales/credit-notes/CreditNotesPage.tsx` (8 rows)
- `web/src/modules/sales/retainers/RetainerInvoicesPage.tsx` (8 rows)
- `web/src/modules/sales/CommissionRulesPage.tsx` (7 rows)
- `web/src/modules/sales/sales/SalesNewPage.tsx` (7 rows)
- `web/src/modules/sales-order/delivery-receipt/DeliveryReceiptListPage.tsx` (6 rows)
- `web/src/modules/sales/recurring/RecurringInvoicesPage.tsx` (6 rows)
- `web/src/modules/quotation/tax-mngt/CurrencyListPage.tsx` (5 rows)
- `web/src/modules/quotation/tax-mngt/TaxTypeListPage.tsx` (5 rows)
- `web/src/modules/shipping/ShippingOrdersPage.tsx` (5 rows)
- `web/src/modules/shipping/ShippingRulesPage.tsx` (5 rows)
- `web/src/modules/shipping/DeliveryTripsPage.tsx` (5 rows)
- `web/src/modules/sales/SalesReturnsPage.tsx` (4 rows)
- `web/src/modules/sales-order/sales-order/ReleaseSalesOrderPage.tsx` (3 rows)
- `web/src/modules/sales/collective-invoicing/CollectiveInvoiceListPage.tsx` (3 rows)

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
- Playwright `web/e2e/uiux/p05-sales.spec.ts`: for each mockup above, open the route with the master Simple-view switch ON (and again with it OFF = today) with the existing e2e fixtures at 1440×900 and 390×844, assert the headings, button labels and column headers shown in the mockup, and record `toHaveScreenshot` baselines (`maxDiffPixelRatio: 0.02`) so later phases cannot drift.
- Mockup comparison: `node web/scripts/mockup-compare.mjs <your 1440 shot> visual-reference/after/<A-ID>-<slug>-desktop.png` (and the 390 pair). It writes a side-by-side and a diff % to `web/e2e/uiux/compare/`. Data differs from the mockup, so the % is a guide (investigate if above 30%); the owner judges layout and wording in the Stop-and-verify gate.
- Per-state screenshots for at least one list and one form in scope: empty first-use, no results, error, offline (route abort), permission denied, loading.
- Full mode regression: `npm run test:e2e:routes:full` passes for every route in scope with `VITE_SIMPLE_UI=0`.
- `node scripts/check-ui-rules.mjs` (from P01) reports zero violations in touched files.
- Update `docs/uiux/coverage.csv`: set `status` (done / full-mode-only / n-a with reason) and `pr` for every scope row.

## Stop and verify

Owner opens each target route on a phone and a laptop in Simple mode, compares with `visual-reference/before-after/` for A63 A38 A39 A40 A06 A07 A08 A09 A10 A41, and confirms the wording. Do not start the next phase until this is merged.

## Rollback

Simple mode is behind `VITE_SIMPLE_UI` and the per-user switch; turning it off restores today's screens. Revert the PR if Full mode changed.