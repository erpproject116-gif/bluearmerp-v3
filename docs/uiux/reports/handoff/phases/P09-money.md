# P09 — Money in & out and accounting

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** Do not modify sidebar/header/nav components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign only the content area inside `<main>`. Mockups that show a different sidebar, top bar or bottom tabs are content references only; the code keeps the existing nav. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Paste after the master prompt. Previous phase gate must be green. Scope file: `scope/P09-scope.csv` (118 inventory rows: 21 route, 35 modal, 25 form, 34 table, 3 flow).

## Target screens (match layout, words and states; not every pixel)

| Mockup | Template | Before (rendered from code) | After |
|---|---|---|---|
| A22 Money in & out home (bookkeeper) | T1 | `visual-reference/before-after/A22-money-home-desktop.png` | `visual-reference/after/A22-money-home-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A22-money-home.html` |
| A53 Payments in: receipts applied to invoices | GT | `visual-reference/before-after/A53-payments-in-desktop.png` | `visual-reference/after/A53-payments-in-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A53-payments-in.html` |
| A54 Payments out: disbursements, cheques and 2307 | GT | `visual-reference/before-after/A54-payments-out-desktop.png` | `visual-reference/after/A54-payments-out-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A54-payments-out.html` |
| A23 Manual accounting entry (journal) | T4 | `visual-reference/before-after/A23-journal-entry-desktop.png` | `visual-reference/after/A23-journal-entry-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A23-journal-entry.html` |
| A24 Match bank statement (reconciliation) | T5 | `visual-reference/before-after/A24-bank-match-desktop.png` | `visual-reference/after/A24-bank-match-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A24-bank-match.html` |

## Inventory IDs in scope

- Routes: RT-0077, RT-0078, RT-0079, RT-0082, RT-0083, RT-0091, RT-0092, RT-0093, RT-0094, RT-0096, RT-0098, RT-0099, RT-0100, RT-0104, RT-0105, RT-0108, RT-0109, RT-0111, RT-0113, RT-0115, RT-0116
- Tabs: —
- Modals: MD-0039, MD-0040, MD-0041, MD-0043, MD-0044, MD-0045, MD-0046, MD-0047, MD-0048, MD-0049, MD-0050, MD-0051, MD-0052, MD-0053, MD-0054, MD-0055, MD-0056, MD-0057, MD-0058, MD-0059, MD-0060, MD-0061, MD-0062, MD-0063, MD-0064, MD-0065, MD-0066, MD-0067, MD-0068, MD-0069, MD-0074, MD-0075, MD-0076, MD-0077, MD-0078
- Forms: FM-0028, FM-0029, FM-0031, FM-0032, FM-0033, FM-0034, FM-0035, FM-0036, FM-0037, FM-0038, FM-0040, FM-0041, FM-0042, FM-0043, FM-0044, FM-0045, FM-0046, FM-0047, FM-0048, FM-0049, FM-0050, FM-0059, FM-0061, FM-0062, FM-0063
- Tables: TBL-0031, TBL-0032, TBL-0033, TBL-0036, TBL-0037, TBL-0038, TBL-0039, TBL-0040, TBL-0041, TBL-0042, TBL-0043, TBL-0044, TBL-0046, TBL-0047, TBL-0048, TBL-0049, TBL-0050, TBL-0051, TBL-0052, TBL-0053, TBL-0054, TBL-0056, TBL-0059, TBL-0061, TBL-0063, TBL-0066, TBL-0068, TBL-0069, TBL-0071, TBL-0073, TBL-0074, TBL-0080, TBL-0081, TBL-0082
- Flows: FL-09 Journal entry (RT-0082); FL-10 Bank matching (RT-0078); FL-15 Expense / reimbursement → approval → payment (RT-0026 RT-0331 RT-0076 RT-0113 RT-0115 RT-0105 RT-0114)

High-severity rows (do these first): TBL-0053 OpenBalancePaymentPage (14 columns), FM-0063 SupplierInvoiceModal (21 fields)

## Transactions in this phase (14; full rows in `transactions.csv`)

Build every one with the Guided transaction components from P01 (`<LifecycleStatus>`, `<DocumentChain>`, `<NextAction>`, `<RelatedDocs>`, `<PostingPreview>`, `<ActivityLog>`). "template" rows reuse the named design; the gap row needs the owner to confirm the document exists before any UI.

| TX | Transaction | Lifecycle (from code) | Approval | Posting effect | Design |
|---|---|---|---|---|---|
| TX-009 | Payment from customer (official receipt) | saved → applied to invoices (fin_receipt_applications) → posted (receipt journal); cancell | No | Dr Cash/Bank / Cr Receivable (receipt_journal.go); withholding 2307 lines | A09 A53 (individual) |
| TX-015 | Contract billing milestone | pending → billed → collected | No | Billing creates receivable (contract_billing.go) | T5-GT (template) |
| TX-028 | Pay a supplier | saved → e_approval → approved → posted (journal); 2307 attached | Yes (approval status checked before post) | Dr Payable / Cr Cash/Bank; withholding tax payable (EWT) | A16 A54 (individual) |
| TX-031 | Landed cost (freight, duties) | draft → posted | No | Adds freight/duties to item cost: Dr Inventory / Cr Payable | T5-GT (template) |
| TX-032 | Expense / reimbursement | unpaid → paid; approval via e_approval (entity "expense") | Yes (expense approval) | Dr Expense + Input VAT / Cr Payable or Cash (expense_journals.go, expense_payments.go) | A51 (individual) |
| TX-033 | Recurring expense | schedule → generates expenses | No | Each generated expense posts | T2 (template) |
| TX-060 | Manual accounting entry | draft → posted (or cancelled); reverse | No | Debits = credits to the GL (ledger/poster.go) | A23 (individual) |
| TX-061 | Bank matching | open → matched | No | Clears book vs bank; may create adjusting entries | A24 (individual) |
| TX-062 | Transfer between bank accounts | recorded | No | Dr Bank B / Cr Bank A | A22 (individual) |
| TX-063 | Cheque issued | issued → paid | No | Clears on bank match | A54 (individual) |
| TX-064 | Payments in (receipts list) | see Official receipt | No | see Official receipt | A53 (individual) |
| TX-065 | Payments out (disbursements list) | see Payment voucher | Yes | see Payment voucher | A54 (individual) |
| TX-066 | Budget and amendment | draft → active; amendments | No | None (budget vs actual reporting) | T3 (template) |
| TX-070 | Notes receivable / payable | open → settled | No | Dr/Cr notes accounts | T3 (template) |

## Files you will touch (most rows first; confirm with `git grep` before editing)

- `web/src/modules/finance/acct-ii/ContractsPage.tsx` (6 rows)
- `web/src/modules/finance/BankReconciliationPage.tsx` (5 rows)
- `web/src/modules/finance/ChartOfAccountsPage.tsx` (5 rows)
- `web/src/modules/finance/JournalEntriesPage.tsx` (5 rows)
- `web/src/modules/finance/acct-ii/CheckRegisterPage.tsx` (5 rows)
- `web/src/modules/finance/acct-ii/LandedCostPage.tsx` (5 rows)
- `web/src/modules/finance/acct-ii/NotesPage.tsx` (5 rows)
- `web/src/modules/finance/acct-ii/WithholdingCodesPage.tsx` (5 rows)
- `web/src/modules/finance/banking/BankingPage.tsx` (4 rows)
- `web/src/modules/finance/banking/BankingAccountPage.tsx` (4 rows)
- `web/src/modules/finance/open-payments/OpenBalancePaymentPage.tsx` (4 rows)
- `web/src/modules/finance/PaymentEntriesPage.tsx` (3 rows)
- `web/src/modules/finance/official-receipts/OfficialReceiptListPage.tsx` (3 rows)
- `web/src/modules/finance/payment-vouchers/PaymentVoucherListPage.tsx` (3 rows)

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
- Playwright `web/e2e/uiux/p09-money.spec.ts`: for each mockup above, open the route with the master Simple-view switch ON (and again with it OFF = today) with the existing e2e fixtures at 1440×900 and 390×844, assert the headings, button labels and column headers shown in the mockup, and record `toHaveScreenshot` baselines (`maxDiffPixelRatio: 0.02`) so later phases cannot drift.
- Mockup comparison: `node web/scripts/mockup-compare.mjs <your 1440 shot> visual-reference/after/<A-ID>-<slug>-desktop.png` (and the 390 pair). It writes a side-by-side and a diff % to `web/e2e/uiux/compare/`. Data differs from the mockup, so the % is a guide (investigate if above 30%); the owner judges layout and wording in the Stop-and-verify gate.
- Per-state screenshots for at least one list and one form in scope: empty first-use, no results, error, offline (route abort), permission denied, loading.
- Full mode regression: `npm run test:e2e:routes:full` passes for every route in scope with `VITE_SIMPLE_UI=0`.
- `node scripts/check-ui-rules.mjs` (from P01) reports zero violations in touched files.
- Update `docs/uiux/coverage.csv`: set `status` (done / full-mode-only / n-a with reason) and `pr` for every scope row.

## Stop and verify

Owner opens each target route on a phone and a laptop in Simple mode, compares with `visual-reference/before-after/` for A22 A53 A54 A23 A24, and confirms the wording. Do not start the next phase until this is merged.

## Rollback

Simple mode is behind `VITE_SIMPLE_UI` and the per-user switch; turning it off restores today's screens. Revert the PR if Full mode changed.