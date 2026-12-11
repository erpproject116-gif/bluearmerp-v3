# P08 — Stock: items, on hand, transfers, counts

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** Do not modify sidebar/header/nav components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign only the content area inside `<main>`. Mockups that show a different sidebar, top bar or bottom tabs are content references only; the code keeps the existing nav. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Paste after the master prompt. Previous phase gate must be green. Scope file: `scope/P08-scope.csv` (140 inventory rows: 27 route, 36 modal, 32 form, 32 table, 10 tab, 3 flow).

## Target screens (match layout, words and states; not every pixel)

| Mockup | Template | Before (rendered from code) | After |
|---|---|---|---|
| A65 Stock hub | Hub | `visual-reference/before-after/A65-stock-hub-desktop.png` | `visual-reference/after/A65-stock-hub-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A65-stock-hub.html` |
| A17 Items list | T2 | `visual-reference/before-after/A17-items-list-desktop.png` | `visual-reference/after/A17-items-list-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A17-items-list.html` |
| A18 Add item (replaces 7-tab item modal) | T4 | `visual-reference/before-after/A18-item-add-desktop.png` | `visual-reference/after/A18-item-add-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A18-item-add.html` |
| A19 Stock on hand by branch | T2/T6 | `visual-reference/before-after/A19-stock-on-hand-desktop.png` | `visual-reference/after/A19-stock-on-hand-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A19-stock-on-hand.html` |
| A20 Guided flow: move stock (transfer) | T5 | `visual-reference/before-after/A20-flow-move-stock-desktop.png` | `visual-reference/after/A20-flow-move-stock-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A20-flow-move-stock.html` |
| A21 Fix stock count (adjustment) | T4/T5 | `visual-reference/before-after/A21-stock-fix-desktop.png` | `visual-reference/after/A21-stock-fix-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A21-stock-fix.html` |

## Inventory IDs in scope

- Routes: RT-0201, RT-0202, RT-0204, RT-0206, RT-0207, RT-0208, RT-0209, RT-0210, RT-0214, RT-0215, RT-0216, RT-0224, RT-0225, RT-0226, RT-0229, RT-0230, RT-0231, RT-0232, RT-0233, RT-0240, RT-0242, RT-0243, RT-0244, RT-0245, RT-0248, RT-0249, RT-0250
- Tabs: TB-0193, TB-0194, TB-0195, TB-0196, TB-0197, TB-0198, TB-0199, TB-0237, TB-0238, TB-0239
- Modals: MD-0138, MD-0139, MD-0140, MD-0141, MD-0142, MD-0143, MD-0144, MD-0145, MD-0146, MD-0149, MD-0150, MD-0151, MD-0152, MD-0153, MD-0154, MD-0155, MD-0156, MD-0158, MD-0159, MD-0160, MD-0168, MD-0169, MD-0170, MD-0171, MD-0172, MD-0173, MD-0177, MD-0178, MD-0179, MD-0181, MD-0182, MD-0184, MD-0185, MD-0186, MD-0327, MD-0328
- Forms: FM-0096, FM-0097, FM-0098, FM-0099, FM-0100, FM-0101, FM-0102, FM-0103, FM-0105, FM-0106, FM-0107, FM-0108, FM-0109, FM-0110, FM-0111, FM-0113, FM-0118, FM-0119, FM-0120, FM-0121, FM-0123, FM-0126, FM-0127, FM-0129, FM-0130, FM-0133, FM-0134, FM-0135, FM-0137, FM-0138, FM-0140, FM-0234
- Tables: TBL-0128, TBL-0129, TBL-0130, TBL-0131, TBL-0132, TBL-0133, TBL-0135, TBL-0136, TBL-0137, TBL-0138, TBL-0139, TBL-0140, TBL-0142, TBL-0143, TBL-0149, TBL-0150, TBL-0151, TBL-0152, TBL-0153, TBL-0159, TBL-0160, TBL-0163, TBL-0164, TBL-0165, TBL-0166, TBL-0170, TBL-0171, TBL-0172, TBL-0173, TBL-0176, TBL-0179, TBL-0327
- Flows: FL-06 Stock transfer between branches (RT-0244); FL-07 Stock adjustment / count (RT-0242 RT-0248); FL-30 Stock receipt / issue without PO (RT-0244)

High-severity rows (do these first): FM-0098 ItemMasterModal (29 fields), TBL-0139 StockAdjustmentsPage (13 columns), FM-0118 RepairOrderModal (21 fields), TBL-0149 RepairOrderStatusReport (15 columns), TBL-0176 SerialRegistryListPage (13 columns)

## Transactions in this phase (9; full rows in `transactions.csv`)

Build every one with the Guided transaction components from P01 (`<LifecycleStatus>`, `<DocumentChain>`, `<NextAction>`, `<RelatedDocs>`, `<PostingPreview>`, `<ActivityLog>`). "template" rows reuse the named design; the gap row needs the owner to confirm the document exists before any UI.

| TX | Transaction | Lifecycle (from code) | Approval | Posting effect | Design |
|---|---|---|---|---|---|
| TX-034 | Move stock between branches | draft → pending_approval → approved → in_transit → received (or cancelled) | Yes (/submit-transfer, /approve-transfer) | Stock out at source, in transit, stock in at destination (inventorygl) | A20 (individual) |
| TX-035 | Stock receipt (no PO) | draft → posted | No | Dr Inventory / Cr offset account (inventorygl) | A20 (individual) |
| TX-036 | Stock issue (use, sample, loss) | draft → posted | No | Dr Expense / Cr Inventory (inventorygl) | A20 (individual) |
| TX-037 | Fix stock count (adjustment) | draft → e_approval → completed (or rejected) | Yes (/submit, /approve) | Dr/Cr Inventory vs adjustment account on approval | A21 (individual) |
| TX-038 | Stock count and reconciliation | counted → variance → adjustment request | Via adjustment | Via adjustment | A21 (individual) |
| TX-039 | Serial / lot adjustment | unconfirmed → e_approval → completed (or rejected) | Yes | Inventory adjustment per serial/lot | T5-GT (template) |
| TX-040 | Pack station session | open → completed (or cancelled) | No | Moves units into containers | T8 (template) |
| TX-041 | Container / pallet | in_stock → opened → depleted / shipped (or void) | No | None (tracking) | T2 (template) |
| TX-042 | Scheduled receipt / release (WMS) | in_progress → processed | No | Via goods receipt / release | A20 (individual) |

## Dashboards and reports in this phase (1; full rows in `bi-reports.csv`)

Build each with the BI components from P01 (`KpiCard`, `PeriodCompare`, `FilterBar` + `SavedViews`, `ReportHeader`, `DrillPopover`, `StatementTable`, `AgingBar`, `StatusBoard`, `ExportMenu`, `PrintLayout`, `RotateHint`, BI states). Spec: `visual-reference/design-system/BI-AND-REPORTS.md`. Remove the "Run Report" gate in Simple mode (run on open with the defaults in the mockup). Every underlined number opens `DrillPopover` down to the document (Guided transaction layout). Keep today's API calls and export functions.

| Route | Path | BI template | Design | Filters today | Export/print today | Run Report today |
|---|---|---|---|---|---|---|
| RT-0201 | `/app/inventory` | BI-H | A19 A65 | status | none in code | no |

## Files you will touch (most rows first; confirm with `git grep` before editing)

- `web/src/modules/inventory/ItemMasterModal.tsx` (9 rows)
- `web/src/modules/wms/ScheduledReceiptsPage.tsx` (8 rows)
- `web/src/modules/inventory/serial-lot/SerialTracePage.tsx` (6 rows)
- `web/src/modules/inventory/DepartmentsPage.tsx` (5 rows)
- `web/src/modules/inventory/LocationsPage.tsx` (5 rows)
- `web/src/modules/inventory/ProductBundlesPage.tsx` (5 rows)
- `web/src/modules/inventory/ProjectsPage.tsx` (5 rows)
- `web/src/modules/inventory/serial-lot/LotBatchesListPage.tsx` (5 rows)
- `web/src/modules/inventory/serial-lot/SerialReceivePage.tsx` (5 rows)
- `web/src/modules/inventory/UnitsPage.tsx` (5 rows)
- `web/src/modules/inventory/ItemsPage.tsx` (4 rows)
- `web/src/modules/inventory/serial-lot/SerialMovementsListPage.tsx` (4 rows)
- `web/src/modules/inventory/StockAdjustmentsPage.tsx` (4 rows)
- `web/src/modules/inventory/StockEntriesPage.tsx` (4 rows)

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
- Playwright `web/e2e/uiux/p08-stock.spec.ts`: for each mockup above, open the route with the master Simple-view switch ON (and again with it OFF = today) with the existing e2e fixtures at 1440×900 and 390×844, assert the headings, button labels and column headers shown in the mockup, and record `toHaveScreenshot` baselines (`maxDiffPixelRatio: 0.02`) so later phases cannot drift.
- Mockup comparison: `node web/scripts/mockup-compare.mjs <your 1440 shot> visual-reference/after/<A-ID>-<slug>-desktop.png` (and the 390 pair). It writes a side-by-side and a diff % to `web/e2e/uiux/compare/`. Data differs from the mockup, so the % is a guide (investigate if above 30%); the owner judges layout and wording in the Stop-and-verify gate.
- Per-state screenshots for at least one list and one form in scope: empty first-use, no results, error, offline (route abort), permission denied, loading.
- Full mode regression: `npm run test:e2e:routes:full` passes for every route in scope with `VITE_SIMPLE_UI=0`.
- `node scripts/check-ui-rules.mjs` (from P01) reports zero violations in touched files.
- Update `docs/uiux/coverage.csv`: set `status` (done / full-mode-only / n-a with reason) and `pr` for every scope row.

## Stop and verify

Owner opens each target route on a phone and a laptop in Simple mode, compares with `visual-reference/before-after/` for A65 A17 A18 A19 A20 A21, and confirms the wording. Do not start the next phase until this is merged.

## Rollback

Simple mode is behind `VITE_SIMPLE_UI` and the per-user switch; turning it off restores today's screens. Revert the PR if Full mode changed.