# RP1 — Shared report parts in `shared/reports/bi/` + scoped CSS

<!-- nav-keep-as-is -->
> **Do not modify sidebar/header/nav components.** The existing sidebar (`<aside>` in `web/src/shell/AppShell.tsx` + `SidebarNav.tsx`) and header (`<header>` + `HeaderFeatureTabs`, module sub-navs) stay exactly as they are. Redesign only what renders inside `<main>` → `<ModuleAccessGate>`. Where a design image shows a different nav, ignore that nav — the code keeps the existing one. See `docs/uiux/reports/handoff/report-pages-fix/reference/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.

Read first: the **Files** block below. Branch: `uiux/report-pages-fix` (one branch for RP0–RP5; one PR per prompt, each cut from updated `main` after the previous prompt is merged). Edit **only** files allowed by `docs/uiux/reports/handoff/report-pages-fix/ALLOWLIST.md`. Tests run only against the **local** dev server and the **demo/test user** — never production, never real customer data.

## Files
**Read:** `docs/uiux/reports/handoff/report-pages-fix/START-HERE.md`, `docs/uiux/reports/handoff/report-pages-fix/ALLOWLIST.md` (§B shared parts, §C new files, §C2 switch host, §C3 backend), `docs/uiux/reports/handoff/report-pages-fix/reference/BI-AND-REPORTS.md` §3, `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md` (incl. §Backend), `.cursor/rules/bluearm-report-pages.mdc` (copied in RP0)
**Create (repo):** `web/src/shared/reports/bi/**`, `web/src/shared/reports/reports.css`, `web/src/shared/uiMode.ts`, `web/src/modules/dashboard/SimpleViewMasterSwitch.tsx`, `api/migrations/354_user_simple_view_enabled.sql`, `api/migrations/rollback/354_user_simple_view_enabled.down.sql`, `api/internal/platform/uiprefs/**`
**Edit (repo):** opt-in props only in ALLOWLIST §B files; one line in `web/src/modules/dashboard/HomeCustomizePanel.tsx` (§C2); one registration line + import in `api/cmd/server/main.go` (§C3)

## Do
0. **Do not modify sidebar/header/nav components.** No edits under `web/src/shell/**`, `App.tsx`, `routes/**`, theme/branding CSS, auth or permission files.
Build the parts from `docs/uiux/reports/handoff/report-pages-fix/reference/BI-AND-REPORTS.md` §3 as **new** files in `web/src/shared/reports/bi/`: `ReportHeader` (title as `h2` — the shell header already shows the page `h1`; holds date range, saved views, Export/Print — **no Simple/Full toggle**; the mode comes from the master switch), `ReportFilterBar`, `KpiCard`, `PeriodCompare`, `ChangeCell`, `StatementTable`, `AgingBar`, `StatusBoard`, `DrillNumber` / `DrillPopover` (use `drillLinks.ts`: `canDrill(me, href)` = `hasPermission(me, permissionCodeForHref(href), "read")`), `ExportMenu` (calls the existing export functions only), `PrintLayout`, `ReportStates`, `RotateHint`, `QuestionHub`.
- **No `reportMode.ts`.** Reports read the master switch `simpleViewEnabled()` from `web/src/shared/uiMode.ts` (P02 has not been done — create it here exactly as `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md` describes: localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}`, missing = OFF). **Default OFF = today's report.** Also create `web/src/modules/dashboard/SimpleViewMasterSwitch.tsx` and add the one line to `web/src/modules/dashboard/HomeCustomizePanel.tsx` (Customize Home panel).
- Styles only in `web/src/shared/reports/reports.css`: classes start with `rpt-`, every rule nested under `.rpt-root`; use existing tokens (`brand-50/600`, `stroke`, `text-primary/secondary`) — do not redefine tokens.
- Opt-in props only on existing shared files (e.g. `ReportPageLayout` gets optional `simple`, `autoRun`, `kpis`; defaults keep today's output).
- Unit tests for each part incl. `canDrill` false → plain text, and one non-report caller snapshot per changed shared file.
- No page is converted yet.
- **Master switch backend (§C3), part of RP1:** add `api/migrations/354_user_simple_view_enabled.sql` (+ rollback file in `api/migrations/rollback/`), the new package `api/internal/platform/uiprefs/` with self-only `GET/PATCH /api/v1/users/me/ui-preferences`, and ONE added line `uiprefs.RegisterRoutes(protected, pool)` in `api/cmd/server/main.go`. `uiMode.ts`: server wins on load, localStorage cache/offline fallback, last-write-wins toggle, missing/error → OFF. Run `go test ./internal/platform/uiprefs/...` and backend checks B1–B8.

## Acceptance checks (every prompt)
1. **Nav pixel-unchanged:** `e2e/uiux/p02-nav-baseline.spec.ts` (aside + header only, 1440 / 1100 / 390 with drawer open and closed) passes with `maxDiffPixels: 0` against the RP0 baseline; `docs/uiux/reports/handoff/report-pages-fix/check-nav-unchanged.mjs` passes.
2. **Routes still resolve:** every route in `docs/uiux/reports/handoff/report-pages-fix/report-routes.csv` for this prompt opens without a console error; the 5 redirects still land on the same target; `npm run test:e2e:routes:full` passes.
3. **Data and permissions unchanged:** for each touched report, the list of API calls (method + path + query keys) recorded in RP0 is the same after the change; no new endpoint; no permission code added, removed or loosened; a user without the module still gets the existing `ModuleAccessGate` screen.
4. **Mobile OK at 390 px:** report content fits under the existing header/drawer with no sideways page scroll (wide tables scroll inside their own box); nothing hidden behind `FloorBottomNav` where it shows (bottom padding is added inside `.rpt-root` only).
5. **Honest states:** loading, empty, error and "no permission" states are real; government generators still say "Not yet available"; scheduled email and saved-view share/pin are not shown as working features; no real customer data in fixtures or screenshots.
6. **Scope:** `docs/uiux/reports/handoff/report-pages-fix/check-report-scope.mjs` passes — only allowlisted files changed.
7. **Master switch OFF = today:** with the master switch OFF (never set; default for every user incl. new users and the demo persona) each touched report matches its RP0 "before" screenshot at 1440 and 390 (content, `maxDiffPixels: 0`) and keeps today's Run Report button and filters. No Simple-only element (answer sentence, KPI row, question cards, Simple labels) is in the OFF DOM.
8. **One switch, presentation only:** no per-page Simple/Full control; the API calls recorded with the switch OFF and ON are identical; the same user sees the same rows, drill links and export in both modes.

## Red-team (check before saying done)
- **Scope creep:** did any edit reach the shell, routes, theme tokens, API, auth or a file in ALLOWLIST §D/§E? Did a "small refactor" sneak into a shared file? Revert it.
- **Shared-file regressions:** `ReportPageLayout`, `ReportTableStates`, `ReportDatePresets`, `ReportDateRangePicker`, `BiChart` are used by non-report screens (statutory books, items, production costs, sales-price batch grid, Home widgets). Default output must stay identical — prove it with a test for one non-report caller of each file you changed.
- **Permission leaks in drill-downs:** every new clickable number/row links only when `hasPermission(me, permissionCodeForHref(href), "read")` is true; otherwise it renders as plain text (no hidden link, no prefetch). Never put data in the drill view that the report's API response didn't already return. No URL that exposes a document id to someone who can't open that document.
- **Export / print:** Export still goes through the existing `/bi/export/{reportKey}` proxy or the existing `downloadReportCsv` — never a new client-side dump of more columns than the screen shows; print pages show the same rows as the screen.
- **Saved views:** stay private per user (code filters by `tenant_id` + `user_id`); do not add share, pin-for-team or schedule UI that pretends to work.
- **Auto-run:** if a report runs on open when the master switch is ON, it must use the same default filters and must not fire a heavier query than the existing Run button did; with the switch OFF the Run button and today's behaviour stay.
- **Simple leaking into Full:** does any Simple-only path run with the master switch OFF (default props, CSS that applies without a class, "runs on open" replacing Run, Simple labels)? Gate it behind `simpleViewEnabled()`.
- **Second mode store:** any `reportMode.ts`, `?mode=` query or per-page toggle that could turn Simple on? Remove it.
- **Default ON by accident:** is the switch ON for new users or the demo persona (build flag, onboarding step)? It must be OFF.
- **Stale claims:** re-check against the latest code before writing that something exists.
- **Master switch backend:** IDOR on `/users/me/ui-preferences` (any id in path/query/body) · mass assignment on the users PATCH (strict decoding must reject unknown fields) · migration locking a large `users` table (`set local lock_timeout`) · stale localStorage cache showing ON (server wins on load; cache keyed by tenant+user; sign-out clears the signal) · out-of-order PATCH responses.

## Master switch backend — acceptance (B1–B8)
Full list: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md` §Backend. B1 after migration every existing/new/demo user is OFF · B2 cross-device sync · B3 self only, no id accepted · B4 tenant isolation · B5 401 unauthenticated · B6 OFF = today's screens · B7 migration reversible (manual rollback file) · B8 lock-safe migration.

## Finish
Before you finish this prompt, run from `web/`:
```
node scripts/check-nav-unchanged.mjs origin/main
node scripts/check-report-scope.mjs ../docs/uiux/reports/handoff/report-pages-fix/allowlist.json origin/main
npx tsc -b && npm run test:unit && npm run lint --if-present
npx playwright test e2e/uiux/p02-nav-baseline.spec.ts e2e/uiux/reports
```
All must pass. If a protected or non-allowlisted file seems to need a change, STOP and write the reason in `docs/uiux/reports/BLOCKERS.md` instead of editing it.
