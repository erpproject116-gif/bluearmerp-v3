# RP0 — Preflight: latest code, baselines, guards (no UI change)

<!-- nav-keep-as-is -->
> **Do not modify sidebar/header/nav components.** The existing sidebar (`<aside>` in `web/src/shell/AppShell.tsx` + `SidebarNav.tsx`) and header (`<header>` + `HeaderFeatureTabs`, module sub-navs) stay exactly as they are. Redesign only what renders inside `<main>` → `<ModuleAccessGate>`. Where a design image shows a different nav, ignore that nav — the code keeps the existing one. See `docs/uiux/reports/handoff/report-pages-fix/reference/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.

Read first: the **Files** block below. Branch: `uiux/report-pages-fix` (one branch for RP0–RP5; one PR per prompt, each cut from updated `main` after the previous prompt is merged). Edit **only** files allowed by `docs/uiux/reports/handoff/report-pages-fix/ALLOWLIST.md`. Tests run only against the **local** dev server and the **demo/test user** — never production, never real customer data.

## Files
**Read (package, in the repo at `docs/uiux/reports/handoff/report-pages-fix/`):**
- `docs/uiux/reports/handoff/report-pages-fix/START-HERE.md` — setup steps for the user
- `docs/uiux/reports/handoff/report-pages-fix/README.md`, `docs/uiux/reports/handoff/report-pages-fix/ALLOWLIST.md`, `docs/uiux/reports/handoff/report-pages-fix/allowlist.json`, `docs/uiux/reports/handoff/report-pages-fix/report-routes.csv`
- `docs/uiux/reports/handoff/report-pages-fix/reference/EXISTING-NAV-KEEP-AS-IS.md`, `docs/uiux/reports/handoff/report-pages-fix/reference/BI-AND-REPORTS.md`, `docs/uiux/reports/handoff/report-pages-fix/reference/NAV-BASELINE.md`
- `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`, `docs/uiux/reports/handoff/report-pages-fix/ACCEPTANCE-AND-RED-TEAM.md`

**Copy in step 1 (package → repo):**
- `docs/uiux/reports/handoff/report-pages-fix/rules/bluearm-report-pages.mdc` and `docs/uiux/reports/handoff/report-pages-fix/rules/bluearm-uiux-simplify.mdc` → `.cursor/rules/`
- `docs/uiux/reports/handoff/report-pages-fix/check-nav-unchanged.mjs` and `docs/uiux/reports/handoff/report-pages-fix/check-report-scope.mjs` → `web/scripts/`
- `docs/uiux/reports/handoff/report-pages-fix/openspec/changes/report-pages-fix/` → `openspec/changes/report-pages-fix/`

**Create (repo):** `web/e2e/uiux/p02-nav-baseline.spec.ts` (+ its snapshots), `web/e2e/uiux/reports/api-baseline.spec.ts`, `web/e2e/uiux/reports/api-baseline.json`, `web/e2e/uiux/reports/before/`, `docs/uiux/reports/PREFLIGHT.md`
**Edit (repo):** `web/package.json` — only add the scripts `"check:nav"` and `"check:report-scope"`

## Do
0. **Do not modify sidebar/header/nav components.** No edits under `web/src/shell/**`, `App.tsx`, `routes/**`, theme/branding CSS, auth or permission files.
1. **Copy the package files into the repo first** (from the repo root; skip a file if the same content is already there):
   - `docs/uiux/reports/handoff/report-pages-fix/rules/bluearm-report-pages.mdc` and `docs/uiux/reports/handoff/report-pages-fix/rules/bluearm-uiux-simplify.mdc` → `.cursor/rules/` (create `.cursor/rules/` if missing)
   - `docs/uiux/reports/handoff/report-pages-fix/check-nav-unchanged.mjs` and `docs/uiux/reports/handoff/report-pages-fix/check-report-scope.mjs` → `web/scripts/`
   - `docs/uiux/reports/handoff/report-pages-fix/openspec/changes/report-pages-fix/` → `openspec/changes/report-pages-fix/`
   - Add `"check:nav": "node scripts/check-nav-unchanged.mjs"` and `"check:report-scope": "node scripts/check-report-scope.mjs docs/uiux/reports/handoff/report-pages-fix/allowlist.json"` to `web/package.json` scripts (nothing else in `web/package.json`).
2. **Check the latest code.** `git fetch && git log -1 origin/main`. This pack was checked against **cdd8234f**. If main moved, run `git diff cdd8234f..origin/main --stat -- web/src/shell web/src/modules web/src/shared/reports web/src/shared/charts` and note anything that changes the allowlist in `docs/uiux/reports/PREFLIGHT.md`.
3. Confirm every path in `docs/uiux/reports/handoff/report-pages-fix/ALLOWLIST.md` still exists (`node -e` over `docs/uiux/reports/handoff/report-pages-fix/allowlist.json`). Missing or moved → list it in `docs/uiux/reports/PREFLIGHT.md`; do not guess a new path.
4. **Nav baseline (P02 has not been done — create it here).** Create `web/e2e/uiux/p02-nav-baseline.spec.ts` exactly as described in `docs/uiux/reports/handoff/report-pages-fix/reference/NAV-BASELINE.md` (6 routes, 1440 / 1100 / 390 with drawer closed and open, `aside` + `header` only, `maxDiffPixels: 0`) and record the baselines **before** any UI change.
5. Create `web/e2e/uiux/reports/api-baseline.spec.ts`: for each route in `docs/uiux/reports/handoff/report-pages-fix/report-routes.csv`, open it on the **local** dev server as the **demo/test user** (never production, never real customer data), record API requests (method, path, sorted query keys) into `web/e2e/uiux/reports/api-baseline.json`. Later prompts compare against this file.
6. Screenshot each report route at 1440 and 390 into `web/e2e/uiux/reports/before/` for the before/after notes. These are the reference for **master switch OFF = today** (acceptance 7).
7. Read `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md` (incl. §Backend). Note whether `web/src/shared/uiMode.ts` exists. Check the latest migration number in `api/migrations/` (cdd8234f ends at `353_sample_guard_role_grants.sql`; the pack uses `354_user_simple_view_enabled.sql` — if 354 is taken, use the next free number and update §C3 in `docs/uiux/reports/handoff/report-pages-fix/ALLOWLIST.md` **and** `docs/uiux/reports/handoff/report-pages-fix/allowlist.json`). Check `api/cmd/server/main.go` still registers `branding.RegisterRoutes(protected, pool)` inside the protected group. Confirm `web/src/modules/dashboard/HomeCustomizePanel.tsx` still exists at `/app/dashboard` with the Customize button; if it moved, stop and list it in `docs/uiux/reports/PREFLIGHT.md`.
No changes to any page component in this prompt.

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
