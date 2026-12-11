# P14 — System states, print pages and the long tail by template

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** Do not modify sidebar/header/nav components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign only the content area inside `<main>`. Mockups that show a different sidebar, top bar or bottom tabs are content references only; the code keeps the existing nav. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Paste after the master prompt. Previous phase gate must be green. Scope file: `scope/P14-scope.csv` (307 inventory rows: 77 route, 65 form, 93 modal, 69 table, 3 tab).

## Target screens (match layout, words and states; not every pixel)

| Mockup | Template | Before (rendered from code) | After |
|---|---|---|---|
| A33 Permission denied (page state) | T10 | `visual-reference/before-after/A33-permission-denied-desktop.png` | `visual-reference/after/A33-permission-denied-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A33-permission-denied.html` |
| A34 Page error + offline (replaces "Cannot reach the API" CORS text) | T10 | `visual-reference/before-after/A34-error-offline-desktop.png` | `visual-reference/after/A34-error-offline-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A34-error-offline.html` |
| A35 Empty state: first use (replaces "No rows yet. Press F2") | T2 | `visual-reference/before-after/A35-empty-first-use-desktop.png` | `visual-reference/after/A35-empty-first-use-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A35-empty-first-use.html` |
| A36 Template T2 applied: repair jobs (After-sales) | T2 | `visual-reference/before-after/A36-template-applied-services-desktop.png` | `visual-reference/after/A36-template-applied-services-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A36-template-applied-services.html` |

## Inventory IDs in scope

- Routes: RT-0008, RT-0009, RT-0015, RT-0019, RT-0033, RT-0034, RT-0035, RT-0036, RT-0037, RT-0039, RT-0040, RT-0041, RT-0042, RT-0071, RT-0072, RT-0073, RT-0074, RT-0075, RT-0114, RT-0141, RT-0142, RT-0154, RT-0255, RT-0258, RT-0259, RT-0260, RT-0262, RT-0263, RT-0264, RT-0265, RT-0267, RT-0268, RT-0269, RT-0270, RT-0271, RT-0272, RT-0273, RT-0274, RT-0275, RT-0276 … (+37 more in scope CSV)
- Tabs: TB-0177, TB-0178, TB-0179
- Modals: MD-0003, MD-0004, MD-0011, MD-0012, MD-0013, MD-0014, MD-0015, MD-0016, MD-0017, MD-0018, MD-0019, MD-0020, MD-0021, MD-0022, MD-0023, MD-0024, MD-0038, MD-0070, MD-0071, MD-0081, MD-0161, MD-0162, MD-0163, MD-0187, MD-0188, MD-0189, MD-0190, MD-0193, MD-0194, MD-0197, MD-0198, MD-0199, MD-0200, MD-0201, MD-0202, MD-0203, MD-0204, MD-0205, MD-0206, MD-0207 … (+53 more in scope CSV)
- Forms: FM-0002, FM-0003, FM-0004, FM-0005, FM-0006, FM-0012, FM-0013, FM-0014, FM-0015, FM-0016, FM-0017, FM-0051, FM-0068, FM-0114, FM-0141, FM-0143, FM-0144, FM-0147, FM-0149, FM-0150, FM-0151, FM-0152, FM-0153, FM-0154, FM-0155, FM-0156, FM-0157, FM-0158, FM-0159, FM-0160, FM-0161, FM-0162, FM-0163, FM-0164, FM-0165, FM-0220, FM-0225, FM-0226, FM-0227, FM-0235 … (+25 more in scope CSV)
- Tables: TBL-0003, TBL-0010, TBL-0011, TBL-0012, TBL-0013, TBL-0014, TBL-0055, TBL-0076, TBL-0077, TBL-0144, TBL-0180, TBL-0181, TBL-0182, TBL-0183, TBL-0185, TBL-0186, TBL-0187, TBL-0190, TBL-0194, TBL-0195, TBL-0197, TBL-0198, TBL-0199, TBL-0200, TBL-0201, TBL-0202, TBL-0203, TBL-0204, TBL-0205, TBL-0206, TBL-0207, TBL-0208, TBL-0209, TBL-0210, TBL-0211, TBL-0212, TBL-0213, TBL-0214, TBL-0229, TBL-0244 … (+29 more in scope CSV)

High-severity rows (do these first): FM-0220 pages (27 fields)

## Transactions in this phase (2; full rows in `transactions.csv`)

Build every one with the Guided transaction components from P01 (`<LifecycleStatus>`, `<DocumentChain>`, `<NextAction>`, `<RelatedDocs>`, `<PostingPreview>`, `<ActivityLog>`). "template" rows reuse the named design; the gap row needs the owner to confirm the document exists before any UI.

| TX | Transaction | Lifecycle (from code) | Approval | Posting effect | Design |
|---|---|---|---|---|---|
| TX-092 | Support ticket | open → in_progress → waiting → resolved → closed | No | None | T3 (template) |
| TX-093 | SOP document | draft → published → archived | No | None | T3 (template) |

## Dashboards and reports in this phase (3; full rows in `bi-reports.csv`)

Build each with the BI components from P01 (`KpiCard`, `PeriodCompare`, `FilterBar` + `SavedViews`, `ReportHeader`, `DrillPopover`, `StatementTable`, `AgingBar`, `StatusBoard`, `ExportMenu`, `PrintLayout`, `RotateHint`, BI states). Spec: `visual-reference/design-system/BI-AND-REPORTS.md`. Remove the "Run Report" gate in Simple mode (run on open with the defaults in the mockup). Every underlined number opens `DrillPopover` down to the document (Guided transaction layout). Keep today's API calls and export functions.

| Route | Path | BI template | Design | Filters today | Export/print today | Run Report today |
|---|---|---|---|---|---|---|
| RT-0269 | `/app/platform-command/analytics` | BI-D | A87 | customer | none in code | no |
| RT-0273 | `/app/platform-command/customers/:id/analytics` | BI-D | A87 |  | none in code | no |
| RT-0479 | `/portal/dashboard` | redirect | → /app/hr/client-portal |  | none in code | no |

## Files you will touch (most rows first; confirm with `git grep` before editing)

- `web/src/App.tsx` (15 rows)
- `web/src/modules/services/pages.tsx` (11 rows)
- `web/src/modules/jobcosting/JobCostingPage.tsx` (10 rows)
- `web/src/modules/comms/TeamChatPage.tsx` (7 rows)
- `web/src/modules/operations/OperationsHubPage.tsx` (7 rows)
- `web/src/modules/inventory/after-sales/CustomerWarrantyPage.tsx` (6 rows)
- `web/src/modules/platform/PlatformCustomersPage.tsx` (6 rows)
- `web/src/modules/cms/CmsPagesPage.tsx` (5 rows)
- `web/src/modules/cms/CmsRedirectsPage.tsx` (5 rows)
- `web/src/modules/finance/statutory/Bir2307CertificatesPage.tsx` (5 rows)
- `web/src/modules/operations/OperationsAutomationPage.tsx` (5 rows)
- `web/src/modules/operations/OperationsPacksPage.tsx` (5 rows)
- `web/src/modules/platform/PlatformCustomerDetailPage.tsx` (5 rows)
- `web/src/modules/documentation/DocumentationPage.tsx` (4 rows)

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
- Playwright `web/e2e/uiux/p14-longtail.spec.ts`: for each mockup above, open the route with the master Simple-view switch ON (and again with it OFF = today) with the existing e2e fixtures at 1440×900 and 390×844, assert the headings, button labels and column headers shown in the mockup, and record `toHaveScreenshot` baselines (`maxDiffPixelRatio: 0.02`) so later phases cannot drift.
- Mockup comparison: `node web/scripts/mockup-compare.mjs <your 1440 shot> visual-reference/after/<A-ID>-<slug>-desktop.png` (and the 390 pair). It writes a side-by-side and a diff % to `web/e2e/uiux/compare/`. Data differs from the mockup, so the % is a guide (investigate if above 30%); the owner judges layout and wording in the Stop-and-verify gate.
- Per-state screenshots for at least one list and one form in scope: empty first-use, no results, error, offline (route abort), permission denied, loading.
- Full mode regression: `npm run test:e2e:routes:full` passes for every route in scope with `VITE_SIMPLE_UI=0`.
- `node scripts/check-ui-rules.mjs` (from P01) reports zero violations in touched files.
- Update `docs/uiux/coverage.csv`: set `status` (done / full-mode-only / n-a with reason) and `pr` for every scope row.

## Stop and verify

Owner opens each target route on a phone and a laptop in Simple mode, compares with `visual-reference/before-after/` for A33 A34 A35 A36, and confirms the wording. Do not start the next phase until this is merged.

## Rollback

Simple mode is behind `VITE_SIMPLE_UI` and the per-user switch; turning it off restores today's screens. Revert the PR if Full mode changed.