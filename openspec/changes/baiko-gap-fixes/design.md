# Design — baiko-gap-fixes

## Order and why
Money and privacy first (Step 1), because today a company can run up voice and token use without a hard stop and data reaches Qwen unmasked. Then the rest of Phase 0, because Phase 1 (agent loop) multiplies model calls and needs limits, run records and registry first. Phone fixes are content-only and independent of the backend, so they can follow Phase 0 or run in parallel once John says go. Cost savings come before Phase 1 so the agent loop starts cheap.

## Key choices
| Topic | Choice | Reason |
|---|---|---|
| Voice default | Keep voice on (John D1, 16 Dec 2026); recording only on mic press; no voice-off migration | V8 rewritten; limits (D5) required in Step 1 |
| Settings fallback | Safe defaults on DB error/missing row, not cached; seed one row per tenant | Today `LoadSettings` falls back to defaults that have voice on and legacy approve on |
| Limit checks | All checks fail closed; on block, keyword path / record tables still work with a plain notice | C5, V6 |
| Usage day | Asia/Manila for tokens and voice | Voice already uses Manila; tokens use UTC today |
| Shared counters | Postgres tables (usage per tenant/user/day, rate windows) | No new service; works across API servers |
| Peso cost | Price table in config × tokens/seconds; USD→PHP rate as a setting | Prices change; COST-PLAN says re-check before launch |
| Masking | One choke point wraps every DashScope request: mask per level, fence untrusted blocks | No path can skip it; capture test proves it |
| Clip length | Read duration from the audio container in Go; reject >30 s and unreadable before Alibaba | Byte-size estimate allows minutes of opus |
| copilot.use | Enforce; how stale sessions are handled depends on how permissions load (check first) | Comment in `access.go` says sessions reload after 359 |
| Retention | Move job to the platform job router (pattern: `billing.RegisterJobRoutes`) + a schedule | Today it needs a signed-in user, so a scheduler can't call it |
| Legacy approve | Off only after stored-draft e2e passes; flag kept one release | Avoid breaking seeds and handoffs |
| Phone UI | Page-local state for full-page history; panel as real dialog; dvh + safe area | Fixes history overlay and hidden composer without touching shell |
| Registry | Minimal in Step 2 (for /tools/run), full in P1.2 | Closes the bypass now, avoids doing P1 twice |

## Migrations (planned numbers, verify first)
362 settings seed + limit columns (user daily tokens, monthly ₱, voice defaults) + per-user usage table · 363 rate windows · 364 per-draft idempotency · 365 cost columns + alert log · 366 legacy approve off (after proof). (Contiguous numbering; no voice-off migration.) All with `set local lock_timeout` and `rollback/NNN_*.down.sql`.

## Risks
- Switching the usage day to Manila splits one day's count — say so in the release note.
- Enforcing copilot.use may block users with stale sessions — plain "sign in again" message or DB lookup.
- John decided on 16 Dec 2026 that voice stays on, and recording starts only when the user presses the mic button (D1).
- Shared floating buttons and modals stay, and are checked on phone for responsiveness and broken UI/UX; any fix needs John's OK.

## Not verified on 4c550401
Production region, applied migrations, real phone rendering, Taglish speech accuracy, Alibaba data terms, the exact DashScope thinking-off field for each model, whether a cron exists outside the repo.
