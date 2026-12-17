# Proposal — baiko-gap-fixes

## Why
The assessment of BluearmERP `main` @ `4c550401` (16 Dec 2026) found the repo does not meet the Baiko agent v2 plan yet:
- Voice is on for every company with no voice limit (migration 361, `defaultSettings` in `copilot/settings.go`), against the agreed voice rules V6 and V8.
- The cost limits are not built: the daily token cap fails open and counts UTC days, the company budget is loaded but not checked, there is no per-user or peso limit, and rate limits live in each server's memory (rules C5, C7).
- Masking and untrusted-data fencing exist only as helpers that nothing calls, so data reaches Qwen unmasked.
- `copilot.use` is not enforced, the browser-built approve path is on by default, approve does not re-check record branch/owner, and branch scope covers only `find_stock`.
- Run records are never written, the retention job can't be reached by a scheduler, and key safety tests are missing.
- Phone use of Baiko is hard (100vh page, history over chat, small targets, missing labels, no silence stop).
- Phases 1, 2 and 3 have not started; the repo's `tasks.md` and `PREFLIGHT.md` overstate progress and decisions.

## What changes
1. Step 0: confirm open decisions with John and check region, migrations and preflight items (read-only).
2. Step 1: close money and privacy risks (voice default, voice limits, server-measured clip length, fail-closed Manila-day caps, budgets, shared rate limit, masking + fencing at one choke point).
3. Step 2: finish Phase 0 safety (copilot.use, per-draft idempotency, approve re-checks, branch scope, registry for /tools/run, run records, cost tracking + 80% alert, reachable retention job, legacy approve off, safety tests, real NAV check, truthful docs, shared-file review).
4. Step 3: phone and PWA fixes inside Baiko content only.
5. Step 4: model cost savings and measurement.
6. Phases 1–4 of baiko-agent-v2 in the planned order.
7. Separate items that need John's OK (floating button, manifest, shell, SpreadsheetGrid) and an optional non-Baiko item for two old failing web tests.

## What does not change
NAV LOCK (sidebar, header, top navbars, `web/src/shell/**`, `web/src/App.tsx`, `web/src/routes/**`, global styles, the manifest) unless John approves a specific change. Approve-first, in-app only, Qwen/DashScope Singapore only, no lost features, classic stays as fallback. Cost rules C1–C8 and voice rules V1–V8 stay as agreed.

## Impact
- Backend: `api/internal/modules/copilot/**`, `api/internal/modules/helpassistant/{usage,compose,feedback_admin,ranking}.go`, `api/internal/platform/{llm,dashscope}`, one job-router line in `api/cmd/server/main.go`.
- Migrations: planned 362–367 (re-check numbering), each with rollback.
- Frontend: `web/src/modules/help-assistant/**` only, plus `web/scripts/check-nav-unchanged.mjs`.
- Specs: baiko-safety, baiko-cost, baiko-voice, baiko-mobile, baiko-agent, baiko-learning, baiko-enterprise (deltas in `specs/`).
