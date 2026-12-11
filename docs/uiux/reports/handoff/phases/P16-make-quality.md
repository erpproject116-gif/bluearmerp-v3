# P16 — Make (production) and quality checks

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** Do not modify sidebar/header/nav components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign only the content area inside `<main>`. Mockups that show a different sidebar, top bar or bottom tabs are content references only; the code keeps the existing nav. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Paste after the master prompt. Previous phase gate must be green. Scope file: `scope/P16-scope.csv` (60 inventory rows: 12 route, 10 modal, 10 form, 13 table, 14 tab, 1 flow).

## Target screens (match layout, words and states; not every pixel)

| Mockup | Template | Before (rendered from code) | After |
|---|---|---|---|
| A66 Make (production) hub | Hub | `visual-reference/before-after/A66-make-hub-desktop.png` | `visual-reference/after/A66-make-hub-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A66-make-hub.html` |
| A45 Work order: issue materials, finished goods, costs | GT | `visual-reference/before-after/A45-work-order-desktop.png` | `visual-reference/after/A45-work-order-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A45-work-order.html` |
| A46 Recipe / bill of materials | GT | `visual-reference/before-after/A46-bom-desktop.png` | `visual-reference/after/A46-bom-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A46-bom.html` |
| A60 Quality check → non-conformance → corrective action | GT | `visual-reference/before-after/A60-quality-check-desktop.png` | `visual-reference/after/A60-quality-check-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A60-quality-check.html` |

## Inventory IDs in scope

- Routes: RT-0289, RT-0290, RT-0291, RT-0293, RT-0294, RT-0295, RT-0296, RT-0300, RT-0301, RT-0355, RT-0356, RT-0357
- Tabs: TB-0203, TB-0204, TB-0205, TB-0206, TB-0207, TB-0208, TB-0209, TB-0221, TB-0222, TB-0223, TB-0224, TB-0225, TB-0226, TB-0227
- Modals: MD-0191, MD-0192, MD-0195, MD-0196, MD-0232, MD-0251, MD-0252, MD-0253, MD-0254, MD-0255
- Forms: FM-0142, FM-0145, FM-0146, FM-0148, FM-0168, FM-0169, FM-0170, FM-0172, FM-0187, FM-0188
- Tables: TBL-0184, TBL-0188, TBL-0189, TBL-0191, TBL-0192, TBL-0193, TBL-0220, TBL-0221, TBL-0222, TBL-0228, TBL-0252, TBL-0253, TBL-0254
- Flows: FL-16 Recipe (BOM) → work order → issue materials → finished goods → quality check (RT-0253 RT-0292 RT-0203 RT-0227 RT-0291 RT-0254 RT-0302 RT-0295 RT-0251 RT-0228 RT-0290 RT-0294 RT-0296 RT-0357)

High-severity rows (do these first): FM-0142 BomsPage (24 fields)

## Transactions in this phase (8; full rows in `transactions.csv`)

Build every one with the Guided transaction components from P01 (`<LifecycleStatus>`, `<DocumentChain>`, `<NextAction>`, `<RelatedDocs>`, `<PostingPreview>`, `<ActivityLog>`). "template" rows reuse the named design; the gap row needs the owner to confirm the document exists before any UI.

| TX | Transaction | Lifecycle (from code) | Approval | Posting effect | Design |
|---|---|---|---|---|---|
| TX-043 | Recipe / bill of materials | draft → active (status varchar default draft) | No | None (master data used by costing) | A46 (individual) |
| TX-044 | Work order | draft → released → completed (or cancelled); reversal; inspection pending/held/released | No (bulk release allowed) | Material issue: Dr WIP / Cr Inventory; output: Dr Finished goods / Cr WIP; cost postings ( | A45 (individual) |
| TX-045 | Issue materials to production | draft → released / staged → posted | No | Dr WIP / Cr Raw materials | A45 (individual) |
| TX-046 | Finished goods output | staged → posted (or void) | QC hold optional | Dr Finished goods / Cr WIP | A45 (individual) |
| TX-047 | Production cost entry | draft → posted | No | Labour/overhead to WIP (production_costs.go) | A45 (individual) |
| TX-048 | Quality check request | unconfirmed → e_approval → in_progress → completed | Yes | Releases or holds stock (GR / work order inspection status) | A60 (individual) |
| TX-049 | Non-conformance report | open → in_review → closed | No | None | A60 (individual) |
| TX-050 | Corrective action | open → … → closed (default open) | No | None | A60 (individual) |

## Files you will touch (most rows first; confirm with `git grep` before editing)

- `web/src/modules/manufacturing/WorkOrdersPage.tsx` (14 rows)
- `web/src/modules/quality/NcrsPage.tsx` (9 rows)
- `web/src/modules/quality/QcRequestsPage.tsx` (6 rows)
- `web/src/modules/manufacturing/BomsPage.tsx` (5 rows)
- `web/src/modules/quality/CapaPage.tsx` (5 rows)
- `web/src/modules/production/ProductionIssueStationPage.tsx` (4 rows)
- `web/src/modules/production/ProductionCostsPage.tsx` (3 rows)
- `web/src/modules/manufacturing/ProductionOrderNewPage.tsx` (3 rows)
- `web/src/modules/manufacturing/WasteReasonsPage.tsx` (3 rows)
- `web/src/modules/production/ProductionWeighPartsPage.tsx` (3 rows)
- `web/src/modules/production/ProductionHubPage.tsx` (2 rows)
- `web/src/modules/production/ProductionReceiveStationPage.tsx` (2 rows)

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
- Playwright `web/e2e/uiux/p16-make-quality.spec.ts`: for each mockup above, open the route with the master Simple-view switch ON (and again with it OFF = today) with the existing e2e fixtures at 1440×900 and 390×844, assert the headings, button labels and column headers shown in the mockup, and record `toHaveScreenshot` baselines (`maxDiffPixelRatio: 0.02`) so later phases cannot drift.
- Mockup comparison: `node web/scripts/mockup-compare.mjs <your 1440 shot> visual-reference/after/<A-ID>-<slug>-desktop.png` (and the 390 pair). It writes a side-by-side and a diff % to `web/e2e/uiux/compare/`. Data differs from the mockup, so the % is a guide (investigate if above 30%); the owner judges layout and wording in the Stop-and-verify gate.
- Per-state screenshots for at least one list and one form in scope: empty first-use, no results, error, offline (route abort), permission denied, loading.
- Full mode regression: `npm run test:e2e:routes:full` passes for every route in scope with `VITE_SIMPLE_UI=0`.
- `node scripts/check-ui-rules.mjs` (from P01) reports zero violations in touched files.
- Update `docs/uiux/coverage.csv`: set `status` (done / full-mode-only / n-a with reason) and `pr` for every scope row.

## Stop and verify

Owner opens each target route on a phone and a laptop in Simple mode, compares with `visual-reference/before-after/` for A66 A45 A46 A60, and confirms the wording. Do not start the next phase until this is merged.

## Rollback

Simple mode is behind `VITE_SIMPLE_UI` and the per-user switch; turning it off restores today's screens. Revert the PR if Full mode changed.