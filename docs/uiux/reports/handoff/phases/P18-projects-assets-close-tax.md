# P18 — Projects, fixed assets, month/year-end close and BIR forms

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** Do not modify sidebar/header/nav components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign only the content area inside `<main>`. Mockups that show a different sidebar, top bar or bottom tabs are content references only; the code keeps the existing nav. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Paste after the master prompt. Previous phase gate must be green. Scope file: `scope/P18-scope.csv` (40 inventory rows: 15 route, 5 modal, 10 form, 6 table, 4 flow).

## Target screens (match layout, words and states; not every pixel)

| Mockup | Template | Before (rendered from code) | After |
|---|---|---|---|
| A50 Project job costing: budget vs actual | GT | `visual-reference/before-after/A50-project-costing-desktop.png` | `visual-reference/after/A50-project-costing-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A50-project-costing.html` |
| A52 Fixed asset: acquire, depreciate, dispose | GT | `visual-reference/before-after/A52-fixed-asset-desktop.png` | `visual-reference/after/A52-fixed-asset-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A52-fixed-asset.html` |
| A55 Month-end close checklist and year-end close | GT | `visual-reference/before-after/A55-month-end-close-desktop.png` | `visual-reference/after/A55-month-end-close-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A55-month-end-close.html` |
| A56 Government forms (BIR): what is due, ready, filed | GT | `visual-reference/before-after/A56-bir-forms-desktop.png` | `visual-reference/after/A56-bir-forms-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A56-bir-forms.html` |

## Inventory IDs in scope

- Routes: RT-0081, RT-0139, RT-0140, RT-0143, RT-0144, RT-0145, RT-0146, RT-0147, RT-0148, RT-0149, RT-0150, RT-0151, RT-0152, RT-0157, RT-0252
- Tabs: —
- Modals: MD-0042, MD-0072, MD-0073, MD-0079, MD-0080
- Forms: FM-0030, FM-0052, FM-0053, FM-0054, FM-0055, FM-0056, FM-0057, FM-0058, FM-0060, FM-0064
- Tables: TBL-0034, TBL-0035, TBL-0078, TBL-0079, TBL-0083, TBL-0084
- Flows: FL-20 Project → timesheets and costs → billing (RT-0252 RT-0262 RT-0216); FL-21 Acquire asset → monthly depreciation → dispose (RT-0157); FL-22 Month-end close → year-end close (RT-0106 RT-0081 RT-0152); FL-23 Withholding on payments → 2307 certificates → 1601-EQ / VAT 2550M/Q (RT-0141 RT-0114 RT-0140 RT-0146 RT-0096 RT-0143 RT-0151 RT-0150)

## Transactions in this phase (13; full rows in `transactions.csv`)

Build every one with the Guided transaction components from P01 (`<LifecycleStatus>`, `<DocumentChain>`, `<NextAction>`, `<RelatedDocs>`, `<PostingPreview>`, `<ActivityLog>`). "template" rows reuse the named design; the gap row needs the owner to confirm the document exists before any UI.

| TX | Transaction | Lifecycle (from code) | Approval | Posting effect | Design |
|---|---|---|---|---|---|
| TX-058 | Project / job | active → on_hold → completed (or cancelled) | No | Costs tagged to project (budget vs actual) | A50 (individual) |
| TX-059 | Timesheet | recorded | No | Labour cost to project | A50 (individual) |
| TX-067 | Month-end close | open → closed (is_closed) | Owner/accountant | Locks posting to the period | A55 (individual) |
| TX-068 | Year-end close | prepared → closed (periods_locked) | Owner/accountant | Closes income/expense to retained earnings (year_end_close.go) | A55 (individual) |
| TX-069 | Chart of accounts replacement | pending → approved / rejected (or cancelled) | Yes (approval engine + platform console) | Re-maps accounts | T7 (template) |
| TX-071 | Certificate of tax withheld (2307) | draft → issued (or void) | No | None (evidence of EWT already posted on PV) | A56 (individual) |
| TX-072 | VAT return (2550M/2550Q) | prepared from posted sales/purchases (report) | No | None (reads output/input VAT) | A56 (individual) |
| TX-073 | Withholding returns (1601-C, 1601-EQ, 0619) | prepared from posted lines (report) | No | None | A56 (individual) |
| TX-074 | Percentage tax (2551Q) | prepared (report) | No | None | A56 (individual) |
| TX-075 | Books of accounts and attachments | generated | No | None | T6 (template) |
| TX-076 | Acquire an asset | active → fully_depreciated / disposed | No | Dr Fixed asset / Cr Payable or Cash (fixedassets/assets.go) | A52 (individual) |
| TX-077 | Monthly depreciation | draft → posted (or cancelled) | No | Dr Depreciation expense / Cr Accumulated depreciation (depreciation.go) | A52 (individual) |
| TX-078 | Sell or dispose an asset | active → disposed | No | Removes cost and accumulated depreciation; gain/loss (assets.go) | A52 (individual) |

## Files you will touch (most rows first; confirm with `git grep` before editing)

- `web/src/modules/fixedassets/FixedAssetsPage.tsx` (6 rows)
- `web/src/modules/finance/FiscalYearsPage.tsx` (5 rows)
- `web/src/modules/finance/statutory/DocumentSeriesPage.tsx` (5 rows)
- `web/src/modules/finance/statutory/Statutory1601EQPage.tsx` (3 rows)
- `web/src/modules/finance/statutory/Statutory2550Page.tsx` (2 rows)
- `web/src/modules/finance/statutory/StatutoryAttachmentsPage.tsx` (2 rows)
- `web/src/modules/finance/statutory/BooksOfAccountsPage.tsx` (2 rows)
- `web/src/modules/finance/statutory/CompensationWHTPage.tsx` (2 rows)
- `web/src/modules/finance/statutory/TaxpayerProfilePage.tsx` (2 rows)
- `web/src/modules/finance/statutory/VatRegisterPage.tsx` (2 rows)
- `web/src/modules/finance/statutory/YearEndClosePage.tsx` (2 rows)
- `web/src/modules/finance/statutory/StatutoryHubPage.tsx` (1 rows)
- `web/src/modules/finance/statutory/PercentageTaxStubPage.tsx` (1 rows)
- `web/src/App.tsx` (1 rows)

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
- Playwright `web/e2e/uiux/p18-projects-assets-close-tax.spec.ts`: for each mockup above, open the route with the master Simple-view switch ON (and again with it OFF = today) with the existing e2e fixtures at 1440×900 and 390×844, assert the headings, button labels and column headers shown in the mockup, and record `toHaveScreenshot` baselines (`maxDiffPixelRatio: 0.02`) so later phases cannot drift.
- Mockup comparison: `node web/scripts/mockup-compare.mjs <your 1440 shot> visual-reference/after/<A-ID>-<slug>-desktop.png` (and the 390 pair). It writes a side-by-side and a diff % to `web/e2e/uiux/compare/`. Data differs from the mockup, so the % is a guide (investigate if above 30%); the owner judges layout and wording in the Stop-and-verify gate.
- Per-state screenshots for at least one list and one form in scope: empty first-use, no results, error, offline (route abort), permission denied, loading.
- Full mode regression: `npm run test:e2e:routes:full` passes for every route in scope with `VITE_SIMPLE_UI=0`.
- `node scripts/check-ui-rules.mjs` (from P01) reports zero violations in touched files.
- Update `docs/uiux/coverage.csv`: set `status` (done / full-mode-only / n-a with reason) and `pr` for every scope row.

## Stop and verify

Owner opens each target route on a phone and a laptop in Simple mode, compares with `visual-reference/before-after/` for A50 A52 A55 A56, and confirms the wording. Do not start the next phase until this is merged.

## Rollback

Simple mode is behind `VITE_SIMPLE_UI` and the per-user switch; turning it off restores today's screens. Revert the PR if Full mode changed.