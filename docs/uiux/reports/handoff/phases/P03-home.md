# P03 — Home dashboards

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** Do not modify sidebar/header/nav components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign only the content area inside `<main>`. Mockups that show a different sidebar, top bar or bottom tabs are content references only; the code keeps the existing nav. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Paste after the master prompt. Previous phase gate must be green. Scope file: `scope/P03-scope.csv` (9 inventory rows: 5 route, 2 table, 1 form, 1 modal).

## Target screens (match layout, words and states; not every pixel)

| Mockup | Template | Before (rendered from code) | After |
|---|---|---|---|
| A01 Owner home | T1 | `visual-reference/before-after/A01-home-owner-desktop.png` | `visual-reference/after/A01-home-owner-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A01-home-owner.html` |
| A02 Cashier home (role-based) | T1 | `visual-reference/before-after/A02-home-cashier-desktop.png` | `visual-reference/after/A02-home-cashier-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A02-home-cashier.html` |

## Inventory IDs in scope

- Routes: RT-0062, RT-0063, RT-0065, RT-0067, RT-0454
- Tabs: —
- Modals: MD-0034
- Forms: FM-0026
- Tables: TBL-0027, TBL-0028

## Dashboards and reports in this phase (4; full rows in `bi-reports.csv`)

Build each with the BI components from P01 (`KpiCard`, `PeriodCompare`, `FilterBar` + `SavedViews`, `ReportHeader`, `DrillPopover`, `StatementTable`, `AgingBar`, `StatusBoard`, `ExportMenu`, `PrintLayout`, `RotateHint`, BI states). Spec: `visual-reference/design-system/BI-AND-REPORTS.md`. Remove the "Run Report" gate in Simple mode (run on open with the defaults in the mockup). Every underlined number opens `DrillPopover` down to the document (Guided transaction layout). Keep today's API calls and export functions.

| Route | Path | BI template | Design | Filters today | Export/print today | Run Report today |
|---|---|---|---|---|---|---|
| RT-0062 | `/app/dashboard` | BI-D | A01 A02 |  | none in code | no |
| RT-0063 | `/app/dashboard/approvals` | BI-D | A37 | status | none in code | no |
| RT-0065 | `/app/dashboard/onboarding` | BI-D | A01 |  | none in code | no |
| RT-0067 | `/app/dashboard/recent-updates` | BI-D | A01 |  | none in code | no |

## Files you will touch (most rows first; confirm with `git grep` before editing)

- `web/src/modules/dashboard/DashboardPage.tsx` (3 rows)
- `web/src/modules/dashboard/ApprovalsQueuePage.tsx` (2 rows)
- `web/src/modules/auth/ThankYouActivatedPage.tsx` (1 rows)
- `web/src/modules/dashboard/BiReportCard.tsx` (1 rows)
- `web/src/modules/dashboard/FinancialHealthPanel.tsx` (1 rows)
- `web/src/modules/dashboard/HomeCustomizePanel.tsx` (1 rows)

## Do

0. **Do not modify sidebar/header/nav components.** Any change under the protected paths fails `node scripts/check-nav-unchanged.mjs`. Pages render under the existing header (its title, breadcrumb and feature tabs / module sub-nav) and next to the existing sidebar; do not add a second page `h1`, bottom tabs or a module switcher. On phones the existing drawer is the navigation. Approvals inbox (TX-094, moved from P02): `/app/dashboard/approvals` (RT-0063) uses `<GuidedTransaction>` inside the content area (A37); existing approval API only.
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
- Playwright `web/e2e/uiux/p03-home.spec.ts`: for each mockup above, open the route with the master Simple-view switch ON (and again with it OFF = today) with the existing e2e fixtures at 1440×900 and 390×844, assert the headings, button labels and column headers shown in the mockup, and record `toHaveScreenshot` baselines (`maxDiffPixelRatio: 0.02`) so later phases cannot drift.
- Mockup comparison: `node web/scripts/mockup-compare.mjs <your 1440 shot> visual-reference/after/<A-ID>-<slug>-desktop.png` (and the 390 pair). It writes a side-by-side and a diff % to `web/e2e/uiux/compare/`. Data differs from the mockup, so the % is a guide (investigate if above 30%); the owner judges layout and wording in the Stop-and-verify gate.
- Per-state screenshots for at least one list and one form in scope: empty first-use, no results, error, offline (route abort), permission denied, loading.
- Full mode regression: `npm run test:e2e:routes:full` passes for every route in scope with `VITE_SIMPLE_UI=0`.
- `node scripts/check-ui-rules.mjs` (from P01) reports zero violations in touched files.
- Update `docs/uiux/coverage.csv`: set `status` (done / full-mode-only / n-a with reason) and `pr` for every scope row.

## Stop and verify

Owner opens each target route on a phone and a laptop in Simple mode, compares with `visual-reference/before-after/` for A01 A02, and confirms the wording. Do not start the next phase until this is merged.

## Rollback

Simple mode is behind `VITE_SIMPLE_UI` and the per-user switch; turning it off restores today's screens. Revert the PR if Full mode changed.