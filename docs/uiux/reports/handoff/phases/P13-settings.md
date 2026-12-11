# P13 — Settings, users and roles (T7)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** Do not modify sidebar/header/nav components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign only the content area inside `<main>`. Mockups that show a different sidebar, top bar or bottom tabs are content references only; the code keeps the existing nav. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Paste after the master prompt. Previous phase gate must be green. Scope file: `scope/P13-scope.csv` (103 inventory rows: 60 route, 10 form, 17 modal, 16 table).

## Target screens (match layout, words and states; not every pixel)

| Mockup | Template | Before (rendered from code) | After |
|---|---|---|---|
| A31 Settings home (grouped, plain words) | T7 | `visual-reference/before-after/A31-settings-home-desktop.png` | `visual-reference/after/A31-settings-home-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A31-settings-home.html` |
| A32 Users and roles | T7 | `visual-reference/before-after/A32-users-roles-desktop.png` | `visual-reference/after/A32-users-roles-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A32-users-roles.html` |

## Inventory IDs in scope

- Routes: RT-0001, RT-0002, RT-0012, RT-0031, RT-0038, RT-0043, RT-0059, RT-0095, RT-0110, RT-0138, RT-0162, RT-0168, RT-0181, RT-0205, RT-0211, RT-0217, RT-0239, RT-0241, RT-0247, RT-0266, RT-0288, RT-0299, RT-0305, RT-0309, RT-0317, RT-0318, RT-0326, RT-0329, RT-0339, RT-0351, RT-0354, RT-0363, RT-0366, RT-0368, RT-0370, RT-0389, RT-0392, RT-0422, RT-0424, RT-0429 … (+20 more in scope CSV)
- Tabs: —
- Modals: MD-0001, MD-0002, MD-0303, MD-0313, MD-0314, MD-0315, MD-0316, MD-0317, MD-0318, MD-0319, MD-0320, MD-0321, MD-0322, MD-0323, MD-0324, MD-0325, MD-0326
- Forms: FM-0001, FM-0020, FM-0071, FM-0221, FM-0228, FM-0229, FM-0230, FM-0231, FM-0232, FM-0233
- Tables: TBL-0001, TBL-0002, TBL-0090, TBL-0091, TBL-0092, TBL-0310, TBL-0311, TBL-0312, TBL-0319, TBL-0320, TBL-0321, TBL-0322, TBL-0323, TBL-0324, TBL-0325, TBL-0326

## Files you will touch (most rows first; confirm with `git grep` before editing)

- `web/src/modules/shared/ModuleSetupHubPage.tsx` (13 rows)
- `web/src/modules/user-management/users/UsersPage.tsx` (10 rows)
- `web/src/modules/user-management/roles/RolesPage.tsx` (6 rows)
- `web/src/modules/hr/AttendanceSetupPage.tsx` (5 rows)
- `web/src/modules/services/pages.tsx` (5 rows)
- `web/src/modules/user-management/mapping-center/MappingCenterPage.tsx` (5 rows)
- `web/src/modules/user-management/user-permissions/UserPermissionsPage.tsx` (5 rows)
- `web/src/modules/activity-logs/ActivityLogListPage.tsx` (3 rows)
- `web/src/modules/activity-logs/ChangeLogListPage.tsx` (3 rows)
- `web/src/modules/settings/BillingPage.tsx` (3 rows)
- `web/src/modules/settings/SampleDataSettingsPage.tsx` (3 rows)
- `web/src/modules/user-management/help-feedback/HelpFeedbackPage.tsx` (3 rows)
- `web/src/modules/user-management/outbound-webhook/OutboundWebhookPage.tsx` (3 rows)
- `web/src/modules/crm/AlertRulesSettingsPage.tsx` (2 rows)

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
- Playwright `web/e2e/uiux/p13-settings.spec.ts`: for each mockup above, open the route with the master Simple-view switch ON (and again with it OFF = today) with the existing e2e fixtures at 1440×900 and 390×844, assert the headings, button labels and column headers shown in the mockup, and record `toHaveScreenshot` baselines (`maxDiffPixelRatio: 0.02`) so later phases cannot drift.
- Mockup comparison: `node web/scripts/mockup-compare.mjs <your 1440 shot> visual-reference/after/<A-ID>-<slug>-desktop.png` (and the 390 pair). It writes a side-by-side and a diff % to `web/e2e/uiux/compare/`. Data differs from the mockup, so the % is a guide (investigate if above 30%); the owner judges layout and wording in the Stop-and-verify gate.
- Per-state screenshots for at least one list and one form in scope: empty first-use, no results, error, offline (route abort), permission denied, loading.
- Full mode regression: `npm run test:e2e:routes:full` passes for every route in scope with `VITE_SIMPLE_UI=0`.
- `node scripts/check-ui-rules.mjs` (from P01) reports zero violations in touched files.
- Update `docs/uiux/coverage.csv`: set `status` (done / full-mode-only / n-a with reason) and `pr` for every scope row.

## Stop and verify

Owner opens each target route on a phone and a laptop in Simple mode, compares with `visual-reference/before-after/` for A31 A32, and confirms the wording. Do not start the next phase until this is merged.

## Rollback

Simple mode is behind `VITE_SIMPLE_UI` and the per-user switch; turning it off restores today's screens. Revert the PR if Full mode changed.