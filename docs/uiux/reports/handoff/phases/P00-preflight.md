# P00 — Preflight (no UI change)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.


## Do
1. Confirm repo state: `git log -1 --format=%h` (expected cdd8234f or later). Note the hash in the PR.
2. **Blocker check (CORS):** `git grep -n "corsAllowedHeaders" api/internal/platform/config/cors.go` — the list must include `"X-Sample-View"` (the web app sends it from `web/src/shared/api.ts:228` since commit 7e3f5f34). If missing, stop and tell the owner: production sign-in is broken until it is added and deployed (fix = add the header + a test in `cors_test.go` that a preflight with `x-sample-view` returns `Access-Control-Allow-Origin`). That fix is outside this UI plan; do it only if the owner approves.
3. Create `docs/uiux/` and copy in `inventory.csv` as `docs/uiux/coverage.csv` with two extra columns `status` and `pr` (empty). v1.2: also append one row per TX-ID from `transactions.csv` (`id`=TX-ID, `type`=transaction, `name`=plain_name, rest empty) so transactions are tracked like routes; copy `transactions.csv` to `docs/uiux/transactions.csv`.
4. Copy `visual-reference/` to `docs/uiux/visual-reference/` (PNG + HTML; keep it out of the bundle).
5. Run the baseline: `cd web && npm ci && npm run build && npm test && npm run test:e2e:routes:full`. Record failures that already exist in `docs/uiux/BASELINE.md` so later phases are not blamed.
6. Regenerate the route list `npm run e2e:routes:extract` and diff against `inventory.csv` route paths. New routes since cdd8234f get new RT ids at the end (RT-0485…) with a template, in `coverage.csv`.

7. <!-- nav-shell-recheck --> **Keep-as-is nav check.** `git diff cdd8234f..HEAD --stat -- web/src/shell web/src/App.tsx web/src/routes web/src/branding-shell.css web/src/theme.css`. If anything changed, update `EXISTING-NAV-KEEP-AS-IS.md` notes in `docs/uiux/` before any phase starts — the rule is still: **do not modify sidebar/header/nav components**; only the content area changes.
8. Copy `tools/check-nav-unchanged.mjs` (and, for the report work, `tools/check-report-scope.mjs`) into `web/scripts/`, and record the nav screenshot baseline from P02 (`e2e/uiux/p02-nav-baseline.spec.ts`) now, before any UI change. If the owner wants **report pages first**, go straight to `report-pages-fix/prompts/RP0.md` after this preflight.
9. <!-- master-preflight --> Read `master-switch/MASTER-SWITCH.md`. Confirm `web/src/modules/dashboard/HomeCustomizePanel.tsx` (Customize Home panel, `/app/dashboard`) still exists; record the "before" content screenshots that the master-switch-OFF checks compare against.

## Stop and verify
Owner reads BASELINE.md and the route diff. CORS status is known. Nav baseline images exist and `check-nav-unchanged.mjs` passes on a clean branch.
