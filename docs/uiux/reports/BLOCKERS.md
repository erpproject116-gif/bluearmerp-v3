# Report pages fix — blockers (RP0)

## B-RP0-5 — v1.3 report mockups missing (blocks pixel pass)

**Observed (2026-12-11, Agent RP0 start):** `docs/uiux/reports/handoff/visual-reference/after/` does not exist. Under `visual-reference/` there are design-system markdown files, `after-html/screens.json`, `before-after/before-map*.json`, and `MASTER-SWITCH.md`. There are no `Axx-*-desktop.png` / `-mobile.png` files, no `after-html/Axx-*.html`, no `module-sheets/`, and no `design-system/bi-gallery.html`.

A search for `A68` in the repo and in `C:\Users\John Ranel\Downloads` returned no files. Downloads still only has the old v1.0 `A01`–`A36` set. Those were **not** used.

**Impact:** RP0 stops. No branch, no UI edit, no Playwright run. RP1–RP5 pixel matching cannot start until the v1.3 files are copied into `docs/uiux/reports/handoff/visual-reference/after/` (and the matching `after-html/`, `before-after/` PNGs, `module-sheets/`, and `design-system/` gallery files).

**Owner action:** copy the v1.3 pack into that folder, then say `continue`.

## B-RP0-1 — Local API cannot complete demo session (blocks Playwright baselines)

**Observed (2026-12-10, re-checked 2026-12-11):** `go run ./cmd/server` listens on `:8080`, but logs:

`failed SASL auth: FATAL: password authentication failed for user "postgres"` against the Supabase Postgres host (`db.<project>.supabase.co:5432`). `GET /health` returns 200. `GET /health/schema` timed out. Docker is not installed on this machine (`docker` not in PATH), so local `54322` Postgres is not an alternative.

Playwright nav baseline then fails with:

`Demo sign-in did not reach /app (still on http://localhost:5173/signin)` — page stuck on **Loading session…**

RP0 on 11 Dec **stopped** here: no auth workaround, no fake snapshots.

**Impact:** Cannot record `p02-nav-baseline` snapshots, `api-baseline.json`, or `e2e/uiux/reports/before/` screenshots until local API has a working `DATABASE_URL` / Supabase DB password for this machine.

**Not done in RP0 (by design until unblocked):**
- `npx playwright test e2e/uiux/p02-nav-baseline.spec.ts --update-snapshots`
- Full pass of `e2e/uiux/reports` API + before screenshots

**Specs are in place** and ready to run once DB auth is fixed:
- `web/e2e/uiux/p02-nav-baseline.spec.ts`
- `web/e2e/uiux/reports/api-baseline.spec.ts`
- `web/e2e/uiux/reports/before-screenshots.spec.ts`

**Owner action (updated 11 Dec 2026):** the owner said to skip local sign-in, snapshots, and the local database and to start RP1. Baselines were not faked. Nav remains **not proven unchanged** until a later run records them on shell code that matches `origin/main`.

## B-RP0-4 — Pre-existing dirty file outside the allowlist

`api/internal/modules/helpassistant/corpus/help_chunks.json` was already modified in the working tree before RP1 (one long JSON line, not part of this change). `check-report-scope` counts every dirty file, so it fails until that file is reverted or committed on its own. RP1 did not edit it.

## B-RP1-2 — Scope guard could not see uncommitted main.go on Windows

`web/scripts/check-report-scope.mjs` joined two `git diff` calls with `;`. cmd.exe does not treat `;` as a separator, so the working-tree diff of `api/cmd/server/main.go` never reached the checker and §C3 failed even when the only additions were the uiprefs import and `uiprefs.RegisterRoutes(protected, pool)`. The script now runs the two diffs separately. The copy under `docs/uiux/reports/handoff/` was left as shipped.

## B-RP1-1 — Sign-out hook lives in uiMode, not signOut.ts

Clearing the in-memory Simple view flag on sign-out belongs next to `signOutApp` in `web/src/shared/signOut.ts`. That file is not on the allowlist, so it was not edited. `uiMode.ts` listens for Supabase `SIGNED_OUT` after the first `bindUiMode` call instead. Caches stay keyed by tenant and user.


## B-RP0-3 — Unit test fail is outside the report allowlist (not fixed in RP0)

`npm run test:unit` failed in `web/src/shared/requestWaste.guard.test.ts` (“poller only toasts warning and critical”) because `CrmNotificationPoller.tsx` no longer contains the string `n.severity !== "warning"` (it now uses `severe = n.severity === "warning" || n.severity === "critical"`). That file is not in ALLOWLIST §A/§B/§C. RP0 did not change it. Do not widen the allowlist to patch this unless you say so.

## B-RP0-2 — Allowlist gap for RP0-created files (fixed in this PR)

`allowlist.json` `new_globs` omitted `web/e2e/uiux/p02-nav-baseline.spec.ts` (+ snapshots) and the two `.cursor/rules/*.mdc` files that RP0 must create. Added those globs so `check:report-scope` matches the RP0 Files list.
