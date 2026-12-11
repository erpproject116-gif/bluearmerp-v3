# P17 — Service jobs, repairs, warranty and bookings

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** Do not modify sidebar/header/nav components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign only the content area inside `<main>`. Mockups that show a different sidebar, top bar or bottom tabs are content references only; the code keeps the existing nav. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Paste after the master prompt. Previous phase gate must be green. Scope file: `scope/P17-scope.csv` (28 inventory rows: 17 route, 3 modal, 2 form, 3 table, 3 flow).

## Target screens (match layout, words and states; not every pixel)

| Mockup | Template | Before (rendered from code) | After |
|---|---|---|---|
| A67 Service & repairs hub (with bookings) | Hub | `visual-reference/before-after/A67-service-hub-desktop.png` | `visual-reference/after/A67-service-hub-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A67-service-hub.html` |
| A47 Service job: request → job → load slip → billing | GT | `visual-reference/before-after/A47-service-job-desktop.png` | `visual-reference/after/A47-service-job-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A47-service-job.html` |
| A48 Repair order with warranty check and parts | GT | `visual-reference/before-after/A48-repair-order-desktop.png` | `visual-reference/after/A48-repair-order-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A48-repair-order.html` |
| A49 Bookings calendar and booking guided transaction | GT | `visual-reference/before-after/A49-booking-desktop.png` | `visual-reference/after/A49-booking-desktop.png`, `-mobile.png`, HTML `visual-reference/after-html/A49-booking.html` |

## Inventory IDs in scope

- Routes: RT-0003, RT-0005, RT-0007, RT-0010, RT-0011, RT-0020, RT-0021, RT-0022, RT-0023, RT-0024, RT-0430, RT-0431, RT-0433, RT-0434, RT-0436, RT-0440, RT-0442
- Tabs: —
- Modals: MD-0164, MD-0165, MD-0167
- Forms: FM-0115, FM-0116
- Tables: TBL-0145, TBL-0146, TBL-0148
- Flows: FL-17 Service request → service job → load slip → billing (RT-0440 RT-0434 RT-0442 RT-0433 RT-0436); FL-18 Register repair → repair order → parts → release (warranty check) (RT-0003 RT-0005 RT-0006 RT-0007 RT-0010 RT-0013 RT-0011 RT-0008 RT-0015 RT-0009 RT-0060); FL-19 Booking → confirmed → completed → invoice (RT-0020 RT-0021 RT-0022)

## Transactions in this phase (7; full rows in `transactions.csv`)

Build every one with the Guided transaction components from P01 (`<LifecycleStatus>`, `<DocumentChain>`, `<NextAction>`, `<RelatedDocs>`, `<PostingPreview>`, `<ActivityLog>`). "template" rows reuse the named design; the gap row needs the owner to confirm the document exists before any UI.

| TX | Transaction | Lifecycle (from code) | Approval | Posting effect | Design |
|---|---|---|---|---|---|
| TX-051 | Service request | new → under_review → accepted / rejected / duplicate / waiting_for_customer → converted (o | Review step | None | A47 (individual) |
| TX-052 | Service job | draft → open → scheduled → in_progress → on_hold → pending_qc → completed → closed (or can | Yes when required (approval_status) | Materials consumed from stock; billing status not_ready/not_applicable (posting_status fix | A47 A36 (individual) |
| TX-053 | Load slip (tools and parts out/in) | draft → for_approval → approved → released → in_transit → received → closed (or cancelled) | Yes (/submit, /approve) | Stock custody moves (svc_custody_movements) | A47 (individual) |
| TX-054 | Register a repair | open → converted → closed | No | None | A48 (individual) |
| TX-055 | Repair order | received → diagnosing → awaiting_parts → repairing → finished → released | No | Parts issued: Dr Repair cost / Cr Inventory (repair_part_issue.go) | A48 A36 (individual) |
| TX-056 | Warranty claim / asset | active → expired (or void) | No | None | A48 (individual) |
| TX-057 | Booking / appointment | scheduled → confirmed → completed (or cancelled / no_show) | No | None (billing via sales invoice) | A49 (individual) |

## Files you will touch (most rows first; confirm with `git grep` before editing)

- `web/src/modules/services/pages.tsx` (7 rows)
- `web/src/modules/inventory/after-sales/RegisterRepairConsumptionPage.tsx` (4 rows)
- `web/src/modules/booking/BookingsPage.tsx` (4 rows)
- `web/src/modules/inventory/after-sales/RegisterRepairListPage.tsx` (3 rows)
- `web/src/modules/inventory/after-sales/RepairOrderListPage.tsx` (3 rows)
- `web/src/modules/inventory/after-sales/RegisterRepairNewPage.tsx` (2 rows)
- `web/src/modules/inventory/after-sales/RepairOrderNewPage.tsx` (1 rows)
- `web/src/modules/booking/BookingCalendarPage.tsx` (1 rows)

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
- Playwright `web/e2e/uiux/p17-service-booking.spec.ts`: for each mockup above, open the route with the master Simple-view switch ON (and again with it OFF = today) with the existing e2e fixtures at 1440×900 and 390×844, assert the headings, button labels and column headers shown in the mockup, and record `toHaveScreenshot` baselines (`maxDiffPixelRatio: 0.02`) so later phases cannot drift.
- Mockup comparison: `node web/scripts/mockup-compare.mjs <your 1440 shot> visual-reference/after/<A-ID>-<slug>-desktop.png` (and the 390 pair). It writes a side-by-side and a diff % to `web/e2e/uiux/compare/`. Data differs from the mockup, so the % is a guide (investigate if above 30%); the owner judges layout and wording in the Stop-and-verify gate.
- Per-state screenshots for at least one list and one form in scope: empty first-use, no results, error, offline (route abort), permission denied, loading.
- Full mode regression: `npm run test:e2e:routes:full` passes for every route in scope with `VITE_SIMPLE_UI=0`.
- `node scripts/check-ui-rules.mjs` (from P01) reports zero violations in touched files.
- Update `docs/uiux/coverage.csv`: set `status` (done / full-mode-only / n-a with reason) and `pr` for every scope row.

## Stop and verify

Owner opens each target route on a phone and a laptop in Simple mode, compares with `visual-reference/before-after/` for A67 A47 A48 A49, and confirms the wording. Do not start the next phase until this is merged.

## Rollback

Simple mode is behind `VITE_SIMPLE_UI` and the per-user switch; turning it off restores today's screens. Revert the PR if Full mode changed.