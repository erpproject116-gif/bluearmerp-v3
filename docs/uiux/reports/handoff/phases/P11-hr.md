# P11 — People & payroll

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** Do not modify sidebar/header/nav components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign only the content area inside `<main>`. Mockups that show a different sidebar, top bar or bottom tabs are content references only; the code keeps the existing nav. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Paste after the master prompt. Previous phase gate must be green. Scope file: `scope/P11-scope.csv` (170 inventory rows: 38 route, 53 modal, 27 form, 38 table, 8 tab, 6 flow).

## Target screens (match layout, words and states; not every pixel)

| Mockup | Template | Before (rendered from code) | After |
|---|---|---|---|
| A61 People & payroll hub | Hub | `visual-reference/before-after/A61-people-hub-desktop.png` | `visual-reference/after/A61-people-hub-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A61-people-hub.html` |
| A26 Employees list | T2 | `visual-reference/before-after/A26-employees-desktop.png` | `visual-reference/after/A26-employees-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A26-employees.html` |
| A27 Guided flow: pay employees (payroll run) | T5 | `visual-reference/before-after/A27-flow-payroll-desktop.png` | `visual-reference/after/A27-flow-payroll-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A27-flow-payroll.html` |
| A28 Leave requests | T2 | `visual-reference/before-after/A28-leave-desktop.png` | `visual-reference/after/A28-leave-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A28-leave.html` |
| A57 Loans, salary advances and overtime into payroll | GT | `visual-reference/before-after/A57-loans-overtime-desktop.png` | `visual-reference/after/A57-loans-overtime-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A57-loans-overtime.html` |
| A58 Final pay and 13th month (special runs) | GT | `visual-reference/before-after/A58-final-pay-13th-desktop.png` | `visual-reference/after/A58-final-pay-13th-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A58-final-pay-13th.html` |

## Inventory IDs in scope

- Routes: RT-0158, RT-0159, RT-0160, RT-0161, RT-0163, RT-0164, RT-0165, RT-0166, RT-0167, RT-0169, RT-0170, RT-0171, RT-0172, RT-0173, RT-0174, RT-0175, RT-0176, RT-0177, RT-0178, RT-0179, RT-0180, RT-0182, RT-0183, RT-0185, RT-0186, RT-0187, RT-0188, RT-0189, RT-0190, RT-0191, RT-0192, RT-0193, RT-0194, RT-0196, RT-0197, RT-0198, RT-0199, RT-0200
- Tabs: TB-0185, TB-0186, TB-0187, TB-0188, TB-0189, TB-0190, TB-0191, TB-0192
- Modals: MD-0082, MD-0083, MD-0084, MD-0085, MD-0086, MD-0087, MD-0088, MD-0089, MD-0090, MD-0091, MD-0092, MD-0093, MD-0094, MD-0095, MD-0096, MD-0098, MD-0099, MD-0100, MD-0101, MD-0102, MD-0105, MD-0106, MD-0107, MD-0108, MD-0109, MD-0110, MD-0111, MD-0112, MD-0113, MD-0114, MD-0115, MD-0116, MD-0117, MD-0118, MD-0119, MD-0120, MD-0121, MD-0122, MD-0123, MD-0124 … (+13 more in scope CSV)
- Forms: FM-0065, FM-0066, FM-0067, FM-0069, FM-0070, FM-0072, FM-0073, FM-0074, FM-0075, FM-0076, FM-0077, FM-0078, FM-0079, FM-0081, FM-0082, FM-0084, FM-0085, FM-0086, FM-0087, FM-0088, FM-0089, FM-0090, FM-0091, FM-0092, FM-0093, FM-0094, FM-0095
- Tables: TBL-0085, TBL-0086, TBL-0087, TBL-0088, TBL-0089, TBL-0093, TBL-0094, TBL-0095, TBL-0096, TBL-0097, TBL-0098, TBL-0099, TBL-0100, TBL-0101, TBL-0102, TBL-0103, TBL-0104, TBL-0106, TBL-0107, TBL-0108, TBL-0109, TBL-0111, TBL-0112, TBL-0113, TBL-0114, TBL-0115, TBL-0116, TBL-0117, TBL-0118, TBL-0119, TBL-0120, TBL-0121, TBL-0122, TBL-0123, TBL-0124, TBL-0125, TBL-0126, TBL-0127
- Flows: FL-08 Payroll run (RT-0191); FL-24 Loan or salary advance request → pay item deduction (RT-0196 RT-0182 RT-0190); FL-25 Resignation → clearance → final pay (RT-0198 RT-0189); FL-26 13th month pay run (RT-0198); FL-32 Leave request → approval → payroll (RT-0187 RT-0182 RT-0191 RT-0190); FL-35 Overtime from time records → payroll premiums (RT-0163 RT-0166 RT-0167 RT-0191 RT-0190)

High-severity rows (do these first): FM-0081 HrEmployeesPage (39 fields)

## Transactions in this phase (10; full rows in `transactions.csv`)

Build every one with the Guided transaction components from P01 (`<LifecycleStatus>`, `<DocumentChain>`, `<NextAction>`, `<RelatedDocs>`, `<PostingPreview>`, `<ActivityLog>`). "template" rows reuse the named design; the gap row needs the owner to confirm the document exists before any UI.

| TX | Transaction | Lifecycle (from code) | Approval | Posting effect | Design |
|---|---|---|---|---|---|
| TX-079 | Payroll run | pay period open → processed → closed (lock/unlock); payslip draft → posted (or cancelled) | Lock = approval step | Dr Salaries expense / Cr Cash + SSS/PhilHealth/Pag-IBIG/WHT payables (hr/payroll.go) | A27 (individual) |
| TX-080 | Overtime and premiums | computed in payroll from attendance (no separate overtime request document at cdd8234f) | Via time-record review | Part of payroll journal | A57 (individual) |
| TX-081 | Loan and salary advance request | pending → acknowledged → resolved / closed | HR decides | Deductions via pay items (hr_employee_pay_items) | A57 (individual) |
| TX-082 | 13th month pay | preview → run (payslips) | Preview before run | Payroll-type journal | A58 (individual) |
| TX-083 | Final pay | clearance pending → released; preview → run | Clearance release | Last pay + leave cash-out + 13th pro-rate | A58 (individual) |
| TX-084 | Government contributions remittance | draft → ready → filed → paid | No | Dr contributions payable / Cr Cash on payment | A27 (individual) |
| TX-085 | Leave request | draft → submitted → approved / rejected (or cancelled) | Yes (/approve) | Leave ledger balance; paid leave flows to payroll | A28 (individual) |
| TX-086 | Job applicant to hire | pooling → initial_interview → exam → final_interview → hired → onboarding (or rejected) | Interview stages | None | A26 (individual) |
| TX-087 | Discipline case | open → awaiting_explanation → under_review → decided → acknowledged → closed (or cancelled | HR decision | Penalty may become pay deduction (discipline_penalty.go) | T5-GT (template) |
| TX-088 | Client billing (agency staffing) | generated from client time submissions | Client accepts time | Creates receivable via sales invoice | T5-GT (template) |

## Files you will touch (most rows first; confirm with `git grep` before editing)

- `web/src/modules/hr/PerformancePage.tsx` (8 rows)
- `web/src/modules/hr/OffboardingPage.tsx` (8 rows)
- `web/src/modules/hr/WorkplaceProblemsPage.tsx` (8 rows)
- `web/src/modules/hr/DisciplinePage.tsx` (7 rows)
- `web/src/modules/hr/LeavePage.tsx` (7 rows)
- `web/src/modules/hr/ClientsPage.tsx` (6 rows)
- `web/src/modules/hr/PayrollRunsPage.tsx` (6 rows)
- `web/src/modules/hr/RemittancesPage.tsx` (6 rows)
- `web/src/modules/hr/RequestsPage.tsx` (6 rows)
- `web/src/modules/hr/HrOverviewPage.tsx` (5 rows)
- `web/src/modules/hr/ApplicantsPage.tsx` (5 rows)
- `web/src/modules/hr/PortalAccessPage.tsx` (5 rows)
- `web/src/modules/hr/HrEmployeesPage.tsx` (5 rows)
- `web/src/modules/hr/LearningPage.tsx` (5 rows)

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
- Playwright `web/e2e/uiux/p11-hr.spec.ts`: for each mockup above, open the route with the master Simple-view switch ON (and again with it OFF = today) with the existing e2e fixtures at 1440×900 and 390×844, assert the headings, button labels and column headers shown in the mockup, and record `toHaveScreenshot` baselines (`maxDiffPixelRatio: 0.02`) so later phases cannot drift.
- Mockup comparison: `node web/scripts/mockup-compare.mjs <your 1440 shot> visual-reference/after/<A-ID>-<slug>-desktop.png` (and the 390 pair). It writes a side-by-side and a diff % to `web/e2e/uiux/compare/`. Data differs from the mockup, so the % is a guide (investigate if above 30%); the owner judges layout and wording in the Stop-and-verify gate.
- Per-state screenshots for at least one list and one form in scope: empty first-use, no results, error, offline (route abort), permission denied, loading.
- Full mode regression: `npm run test:e2e:routes:full` passes for every route in scope with `VITE_SIMPLE_UI=0`.
- `node scripts/check-ui-rules.mjs` (from P01) reports zero violations in touched files.
- Update `docs/uiux/coverage.csv`: set `status` (done / full-mode-only / n-a with reason) and `pr` for every scope row.

## Stop and verify

Owner opens each target route on a phone and a laptop in Simple mode, compares with `visual-reference/before-after/` for A61 A26 A27 A28 A57 A58, and confirms the wording. Do not start the next phase until this is merged.

## Rollback

Simple mode is behind `VITE_SIMPLE_UI` and the per-user switch; turning it off restores today's screens. Revert the PR if Full mode changed.