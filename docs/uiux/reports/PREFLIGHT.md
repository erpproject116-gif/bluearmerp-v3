# Report pages fix — RP0 preflight

Date: 2026-12-10 (continued 2026-12-11)  
Branch: `uiux/report-pages-fix`  
Pack checked against: `cdd8234f` (`fix(security): close Top-5 M1 guards without Redis`)  
`origin/main` at first RP0 pass: `cdd8234f`  
`origin/main` on 11 Dec 2026: `20470336` (`fix(api): allow X-Sample-View on CORS preflight so sign-in can finish`)

## Package copy
- Handoff copied to `docs/uiux/reports/handoff/`
- Rules → `.cursor/rules/bluearm-report-pages.mdc`, `bluearm-uiux-simplify.mdc`
- Guards → `web/scripts/check-nav-unchanged.mjs`, `check-report-scope.mjs`
- OpenSpec → `openspec/changes/report-pages-fix/`
- `web/package.json` scripts: `check:nav`, `check:report-scope` only

## Allowlist path check
- All existing §edit / §shared_edit / host paths resolve.
- Expected **not yet present** (create in RP1+; not blockers):
  - `web/src/shared/reports/bi/`
  - `web/src/shared/reports/reports.css`
  - `web/src/shared/uiMode.ts`
  - `web/src/modules/dashboard/SimpleViewMasterSwitch.tsx`
  - `api/migrations/354_user_simple_view_enabled.sql` (+ rollback)
  - `api/internal/platform/uiprefs/`
  - `web/e2e/uiux/reports/` (created in this RP0)
- Protected globs (`web/src/shell/**`, `api/**`, etc.) are not concrete files — left alone.

## Master switch / RP1 readiness
| Check | Result |
|-------|--------|
| Latest migration | `353_sample_guard_role_grants.sql` — **354 free** for `354_user_simple_view_enabled.sql` |
| `web/src/shared/uiMode.ts` | Does not exist yet (RP1 creates) |
| `HomeCustomizePanel.tsx` | Exists at `web/src/modules/dashboard/HomeCustomizePanel.tsx` |
| `branding.RegisterRoutes(protected, pool)` | Present in `api/cmd/server/main.go` (~171) |
| AppShell landmarks | `aside` fixed sidebar (~396), `header` sticky (~475), Open menu `aria-label` (~482) |

## Diff note (`cdd8234f..origin/main`, 11 Dec 2026)
`git fetch` then `git diff --stat cdd8234f..origin/main -- web/src/shell web/src/modules web/src/shared/reports web/src/shared/charts`: **empty**.

Whole `cdd8234f..origin/main` is CORS-only (`api/internal/platform/config/cors.go`, `cors_test.go`). No allowlist path moved. Production CORS for `X-Sample-View` is now deployed; that does not unblock local Playwright (still needs a working local `DATABASE_URL`).

## Nav selectors (11 Dec 2026)
Checked against `web/src/shell/AppShell.tsx` (no AppShell edits). Spec selectors were left as in NAV-BASELINE.md:

| Selector | Matches |
|----------|---------|
| `aside.fixed` | Shell sidebar only (`class` includes `fixed` at ~395–396). Other `<aside>`s (e.g. Customize Home panel) are not `.fixed`. |
| `header.sticky` | Shell header only (`class` includes `sticky` at ~475). Other `<header>`s are not `.sticky`. |
| Open menu | `aria-label="Open menu"` at ~482. |

Each selector is intended to match **exactly one** shell landmark. Spec not changed.

## Nav / report baselines
See RP0 finish notes: `web/e2e/uiux/p02-nav-baseline.spec.ts`, `web/e2e/uiux/reports/*`.

## Baselines status
- Specs created: web/e2e/uiux/p02-nav-baseline.spec.ts, web/e2e/uiux/reports/api-baseline.spec.ts, web/e2e/uiux/reports/before-screenshots.spec.ts.
- Snapshot/API/before capture **still blocked** on 11 Dec 2026 — see docs/uiux/reports/BLOCKERS.md B-RP0-1. Nav snapshots folder `web/e2e/uiux/p02-nav-baseline.spec.ts-snapshots/` does not exist. `api-baseline.json` and `web/e2e/uiux/reports/before/` do not exist.
- Did **not** run `--update-snapshots` and did **not** fake baselines.
- **Owner, 11 Dec 2026:** skip the local database and Playwright baselines and start RP1. Nav is **not proven unchanged**. RP0 is not closed.

## RP4 committed (11 Dec 2026)
`63f8ce13` `feat(reports): add Simple answers on stock and sales`. The 34 stock, sales, purchase, CRM, production, and service screens show a short answer and KPI row only when Simple view is on. Reports that waited for Search still wait when the switch is off. With it on, those reports run once on open using the same default filters. Playwright was not run.

## RP5 committed (11 Dec 2026)
`ce2e04f3` `feat(reports): add Simple answers on hubs and dashboards`. The 21 hub, HR, government, dashboard, print, and saved-view screens show a short answer and KPI row only when Simple view is on. Government generators stay unavailable. Saved views stay private. Print answers use `no-print` so the printed rows stay the same. Purchase-request status still waits for Search when the switch is off, and runs once on open when it is on. `tsc` passed. Nav guard passed. Scope guard passes once the dirty help-corpus file is set aside. Playwright was not run. After-screenshots were not taken.

## Final check after RP5 (11 Dec 2026)
The handoff has prompts RP0–RP5 only. There is no RP6 file. Nav guard passed against `origin/main` (88 files, none protected). Scope guard passed for those 88 files once `help_chunks.json` was set aside. No `reportMode` store. Report pages now keep the updated layout with the master switch off. Playwright, `api-baseline.json`, and before/after screenshots are still blocked by B-RP0-1.

## Owner decision (11 Dec 2026) — report layout with Simple view off

**Intended.** “Reports keep their updated layout” with Simple view off stays. RP1 does not put the `simpleViewEnabled()` gate back on the report layout, and does not restore switch copy that says off returns reports to today’s screen.

Simple view still only adds the simpler blocks (short answer, KPI row, run-on-open) when the switch is on. With the switch off, those blocks stay hidden. The updated report layout itself stays visible either way.

## RP3 code is in the working tree (11 Dec 2026)
The 22 aging, book, and status screens show a short answer and KPI row only when Simple view is on. Reports that waited for Search still wait when the switch is off; with it on they run once on open using the same default filters. `InvBookLedgerModal` and `SalesStatusReport` were not edited. `tsc` passed. Nav guard passed. Scope guard passes once the dirty help-corpus file is set aside. Playwright was not run.

## RP2 code is in the working tree (11 Dec 2026)
The ten money screens (financial insights, balance sheet, cash book, cash flow, fund statement via the cash book page, general ledger, profit and loss, trial balance, inventory reconciliation, budget vs actual) show a short answer and KPI row only when Simple view is on. The existing tables, filters, and Run button stay in place when the switch is off. No new API call was added. `tsc` passed. Nav and scope guards passed with the dirty help-corpus file set aside. Playwright was not run.

## RP1 code is in the working tree (11 Dec 2026)
Shared report parts, `uiMode.ts`, the Customize Home switch, and migration 354 are on `uiux/report-pages-fix` (uncommitted). Migration 354 was still free (`353` is still the latest file in `api/migrations/`). The migration was **not** applied to a local database. No report page was converted. Not committed and no pull request yet.

Checks run on 11 Dec 2026:
- `go test ./internal/platform/uiprefs/...` passed. `go build ./cmd/server` passed.
- `npx tsc -b` passed.
- RP1 unit tests passed (`parts.test.tsx`, `uiMode.test.ts`) and the money-format guard passed after display amounts went through `formatAmount`.
- `check-nav-unchanged` passed (no shell files changed).
- `check-report-scope` passed only after setting aside the dirty `help_chunks.json` (B-RP0-4). With that file dirty, the guard still fails.
- Playwright was not run. The owner skipped local sign-in and snapshots. Nav is still not proven pixel-unchanged.
- Full `npm run test:unit` still fails the pre-existing poller assertion in `requestWaste.guard.test.ts` (B-RP0-3). That file was not edited.


## Package refresh (11 Dec 2026)
Re-copied handoff from Downloads/bluearmerp-uiux-report-pages-fix-text-only/bluearmerp-uiux-cursor-handoff into docs/uiux/reports/handoff/. Re-applied B-RP0-2 allowlist globs for .cursor/rules/*.mdc and web/e2e/uiux/p02-nav-baseline.spec.ts (+ snapshots) after the new zip overwrote them.

## START-HERE note after S1
START-HERE.md still says choose **Try free demo** on /signin. After security M1, the password-bearing quick sign-in button is gone. Use **Try guest demo** / /demo, or email/password from local web/.env.local for Playwright (E2E_DEMO_PASSWORD) — never commit that password.

## Prompt disagreement (followed the stricter rule)
`ACCEPTANCE-AND-RED-TEAM.md` tells RP0 to run `check-report-scope.mjs` against `../openspec/changes/report-pages-fix/allowlist.json`. The master RP0 prompt and `web/package.json` `check:report-scope` use `docs/uiux/reports/handoff/report-pages-fix/allowlist.json`. This phase used the **docs** allowlist plus `origin/main` (stricter / owner-specified).
