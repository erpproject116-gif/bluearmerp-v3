# PLAN — baiko-staging-fixes

Branch: `fix/baiko-gap-fixes-step1` (local on John's desktop, HEAD `fea7ae64` + uncommitted privacy UI). Base for comparisons: `4c550401` (main), NAV baseline `880b6731`.
Evidence comes from `baiko-review-2026-12-17/REVIEW.md`. Where something is missing, "based on code search" applies.

## John's decisions (confirmed 17 Dec 2026, Asia/Manila)
- **X2** PWA shortcut in `web/vite.config.ts`: REVERT.
- **X3** Baiko item in `web/src/shell/FloorBottomNav.tsx`: REVERT.
- **X1** `FloatingActionDock`: KEEP hiding it on `/app/baiko`; replace "Bk Baiko" with a proper icon plus "Baiko". Before/after screenshots at 390 px and desktop; John's OK before commit (shared file).
- Correct the false PREFLIGHT claims ("Owner OK" for X3, "O1/O2 not in this change", unproven "367 applied").
- Privacy gate fails safe: on any failure the user still sees the notice text and can continue; ack retried later; never block Baiko. D11 wording stays draft until John approves.
- The ₱ monthly cap counts voice cost (stored per clip) and the help/compose path; USD→PHP rate from config, default 64.05.
- Admin limits: 0 never means unlimited; sane maximums; server-side validation.
- Fix the admin usage voice query; remove invented eval scores; the 80% alert notifies owners/admins in-app; `copilot.use` revoke takes effect immediately; branch checks for the older tools; `copilot_runs` for every answer path; delete-my-chats handles `copilot_runs`; fix the O2 test; voice length not trusted from the browser.
- Real safety tests replace the name-count test.
- QA gate before any commit to main; John's explicit OK per commit. Forward commits only.
- Staging measurement uses a read-only export script, with no new table or migration. New columns and pass marks are in PREFLIGHT-WORKSHEET.md: ≥ 8/10 clips OK; ≥ 17/20 answers correct; zero wrong-company or wrong-branch data; zero actions without approval.
- D5 unchanged: voice 1,800 s/company and 300 s/user per day; 500,000 tokens/company and 100,000/user per day; ₱500/company/month.
- D6–D9: "plan default, built"; to be confirmed at sign-off.
- Order: Step 1 → 2 → 3 → 4 → 5. Work stays on `fix/baiko-gap-fixes-step1`; no push without John's OK.

## Rules for every task
- Nothing is pushed, merged, deployed or run against a shared database without John's explicit OK for that exact action.
- Forward commits only. No amend of pushed work, no force push, no history rewrite.
- NAV LOCK: sidebar, top header, top navbars, `web/src/shell/**`, `web/src/App.tsx`, `web/src/routes/**`, global styles/theme tokens outside `<main>`, the PWA manifest in `web/vite.config.ts` and `web/index.html`. Only the approved reverts (1.2, 1.3) touch these. Shared files (`FloatingActionDock.tsx`, `SpreadsheetGrid.tsx`) only with John's OK and screenshots.
- UI changes are additive and presentation-only, with zero lost features.
- No code copied from Odoo, ERPNext, IDURAR or Akaunting.
- Never print secrets, keys, DSNs or demo passwords.
- No invented numbers: results, scores and costs only from real runs.
- Tick a task only when its check was run and passed; otherwise write "partial: …".

## Step 1 — Freeze and clean up
No new features. Undo what John did not approve, and correct the docs.

### 1.1 Freeze and snapshot
- **Owner:** Cursor
- **Evidence:** Branch `fix/baiko-gap-fixes-step1` HEAD `fea7ae64`; uncommitted: `docs/baiko/PREFLIGHT.md`, `CopilotWorkspacePage.tsx`, `HelpAssistantPanel.tsx`, `helpApi.ts`, untracked `baiko/BaikoPrivacyGate.tsx`
- **Do:** No push, no merge, no deploy, no migration runs. Report `git status`, `git log --oneline 4c550401..HEAD` and `git stash list`. Leave the uncommitted privacy UI uncommitted until task 2.9 makes it fail-safe (it must be committed together with the three modified web files, because `tsc` fails without it).
- **Check:** Report shows the same 15 commits and 5 uncommitted files, or explains any difference.

### 1.2 Revert X2 (PWA shortcut)
- **Owner:** Cursor
- **Evidence:** `web/vite.config.ts` `shortcuts` block added in `5102f3c6`
- **Do:** A forward commit that removes only the `shortcuts` entry. `start_url: "/app/production"` stays. No history rewrite.
- **Check:** `git diff 4c550401 -- web/vite.config.ts` is empty.

### 1.3 Revert X3 (phone bottom bar item)
- **Owner:** Cursor
- **Evidence:** `web/src/shell/FloorBottomNav.tsx` Baiko item + `help||baiko` icon change in `fea7ae64`
- **Do:** A forward commit that restores the file exactly as it was at `4c550401`.
- **Check:** `git diff 4c550401 -- web/src/shell` is empty; `npm run check:nav -- --base 880b6731` passes.

### 1.4 Redo the X1 label (shared file, needs John's OK)
- **Owner:** Cursor → John
- **Evidence:** `web/src/shared/FloatingActionDock.tsx` shows `<span>Bk</span><span>Baiko</span>` (`caf321ac`); `helpAssistantContext.tsx` `obscured={... || onBaikoPage()}`
- **Do:** Keep hiding the button on `/app/baiko`. Replace "Bk" with a proper icon (use the repo's existing icon set; check `web/src` for one before adding anything; `aria-hidden` on the icon) plus the visible word "Baiko". The accessible name stays "Open Baiko"/"Close Baiko". Tap target at least 44×44 px. Don't change any other button on the dock. Take before and after screenshots at 390 px and 1440 px: dock closed, dock open, an ordinary page, and `/app/baiko` (button hidden).
- **Check:** Screenshots in `docs/baiko/screens/x1/`; the label doesn't overlap Send or form fields at 360/390/430 px. Commit only after John's OK.

### 1.5 Correct the false claims in PREFLIGHT
- **Owner:** Cursor
- **Evidence:** `docs/baiko/PREFLIGHT.md` L30 "Owner OK 17 Dec 2026" for X3; L31 "O1 / O2 / D13 — Not in this change"; uncommitted "Owner reported 367 applied on their DB"
- **Do:** X3: "Not approved; reverted 17 Dec 2026 per John". X2: same. X1: "Kept hiding on /app/baiko; label redo pending John's screenshot OK". O1: "done (91a950a2)"; O2: "attempted (234c4bb2); test still failing; fixed in 1.7". 367: "Not verified on any environment" until someone shows the migrations table. Add a section "John's decisions 17 Dec 2026" (copy from PLAN.md `Decisions`). Keep D6–D9 marked "plan default, built — awaiting John's confirmation".
- **Check:** `grep -n "Owner OK" docs/baiko/PREFLIGHT.md` returns nothing for X3; every claim has evidence or says "not verified".

### 1.6 Extend check:nav to the PWA manifest
- **Owner:** Cursor
- **Evidence:** `web/scripts/check-nav-unchanged.mjs` PROTECTED list lacks `web/vite.config.ts` and `web/index.html`
- **Do:** Add `^web\/vite\.config\.ts$` and `^web\/index\.html$` to PROTECTED. Keep the `--base` option. Don't weaken any existing rule and don't add an exception list.
- **Check:** Passes with `--base 880b6731` after 1.2/1.3. A scratch edit to `web/index.html` makes it fail (then undo the scratch edit).

### 1.7 Fix the O2 test
- **Owner:** Cursor
- **Evidence:** `web/src/shared/requestWaste.guard.test.ts` L82 expects `n.severity !== "critical"`, which is not in `CrmNotificationPoller.tsx` (L111 uses `const severe = …`)
- **Do:** Change only the test so it asserts the current behaviour (warning or critical toasts, others skipped). Don't change the poller.
- **Check:** `npx vitest run`: 0 failures.

**STOP 1** — Report the diffs, test output and X1 screenshots. John OKs each commit (X1 separately). No push.

## Step 2 — Blockers
Fix the money, privacy and safety gaps the review found. Each task names the evidence.

### 2.1 Price table and exchange rate from config
- **Owner:** Cursor
- **Evidence:** `api/internal/modules/copilot/pricing.go`: fixed qwen-plus prices, `defaultUSDToPHP = 58.0`
- **Do:** Price by the model actually used: qwen-flash $0.05 in / $0.40 out, qwen-plus $0.40 in / $1.20 out (thinking off) per 1M tokens, ASR `qwen3-asr-flash` $0.000035 per second. An unknown model is priced at the most expensive known rate, never zero. Rate from env `BAIKO_USD_PHP_RATE`, default **64.05**. Prices in one table in code, overridable by env (one variable, documented in `.env.example` with no values filled). Note: list prices from 16 Dec 2026; re-check them before launch.
- **Check:** Unit tests: flash is cheaper than plus; unknown model costs the max rate; rate default 64.05; bad env value falls back to 64.05.

### 2.2 Voice cost per clip, counted in the ₱ cap
- **Owner:** Cursor
- **Evidence:** `voice.go` inserts only `seconds, model`; `copilot_voice_usage.est_cost_php` (365) never filled; voice never checks the ₱ cap
- **Do:** Store `est_cost_php` for every clip. Before calling Alibaba, the voice endpoint checks the monthly ₱ cap (same function as ask). One function `MonthSpendPHP(tenant, month)` = token spend + voice spend for the Manila month. Every budget check uses it.
- **Check:** Test: tokens at ₱490 + voice at ₱11 → next ask and next clip blocked with the plain "paused" message.

### 2.3 help/compose, CMS generate and openai-compat count fully
- **Owner:** Cursor
- **Evidence:** `helpassistant/compose.go` uses only `checkDailyCap` + `recordUsage`; `cms/generate.go` same; `useHelpAssistant.ts` falls back to `/api/v1/help/compose`
- **Do:** Move the budget check and record into a small shared package (e.g. `api/internal/platform/aibudget`) so `helpassistant` and `copilot` both use it without an import cycle. Every model call path checks company day, user day and the ₱ month before calling, and records tokens, per-user usage and ₱ after.
- **Check:** `rg -n 'ChatCompletion' api/internal`: every call site in copilot/helpassistant/cms has a budget check before it (list them in the report). Test: compose blocked when the ₱ cap is hit.

### 2.4 Admin limits: 0 never means unlimited, plus maximums
- **Owner:** Cursor
- **Evidence:** `admin.go` patch accepts any number; `usage.go` `checkDailyCap` returns nil when `capTokens <= 0`
- **Do:** Decision (safer option): **reject** 0, negative or non-numbers with a plain validation message. To turn things off, admins use the existing switches (`enabled`, `voice_enabled`). Proposed maximums (plan default, John to confirm at STOP 5): company tokens/day 1–2,000,000; user tokens/day 1–500,000 and not above company; company voice s/day 60–7,200; user voice s/day 30–1,800 and not above company; ₱/month 1–5,000. Server-side validation in the PATCH handler. Also make `checkDailyCap` with a cap of 0 or less fail closed, and make the `Effective*` getters return the default when a stored value is 0 or less.
- **Check:** Tests: PATCH with 0, -1, too large, or user above company → 422 and nothing saved; a stored 0 in the DB → treated as default, not unlimited.

### 2.5 copilot.use revoke works immediately
- **Owner:** Cursor
- **Evidence:** `access.go` `allowCopilotAsk`/`Approve` return true when the cached `tu.HasPermission` says yes; auth cache `AUTH_CACHE_TTL_SECONDS` (`auth/middleware.go` ~L266)
- **Do:** On every Baiko route (ask, voice, tools/run, approve, feedback, memory, briefing, export/delete), read `copilot.use` fresh from the DB (role permission + user override, as `freshHasCopilotUse` does). Owners and platform superadmins still pass. If the DB read fails → deny (fail closed) with a plain message.
- **Check:** Integration test: grant → ask OK; revoke in DB → the very next ask returns 403 with no wait.

### 2.6 Branch checks for the older tools
- **Owner:** Cursor
- **Evidence:** `tools.go`: `toolOverdueAR`, `toolCRMFollowUps`, `toolUpcomingBookings` have no datascope; registry `BranchData: false` on list_overdue_ar / crm_follow_ups
- **Do:** For every registered tool, record in PREFLIGHT "scoped like its screen" / "company-wide, branch users denied" / "not branch data (why)". At least: list_overdue_ar, crm_follow_ups, list_upcoming_bookings, lookup_entities, smart_notifications, recommend_items, compare_pricing, get_financial_health, cash_position, cash_flow_summary, bookkeeping_health, bi_report_summary, alerts_for_me, plus the entity search. Use `datascope.ApplyUserScopesSQL` the way the matching screen does. If a total can't be scoped, branch-limited users get a plain "not available for your branch" instead of company-wide numbers.
- **Check:** Integration test per tool: a branch-A user never gets branch-B rows or company-wide totals.

### 2.7 Run record for every answer path
- **Owner:** Cursor
- **Evidence:** `runs.go` `recordAskRun` called only from `askOps`; docs mode, greetings, action and `/help/compose` write nothing
- **Do:** Every answer writes one `copilot_runs` row: mode (`docs`/`ops`/`action`/`greeting`/`compose`), status, model (empty for no model call), tokens in/out, latency_ms, est_cost_php, session_id. Tool steps go to `copilot_run_steps` with real per-step latency where available. The SSE `run_finished` event and the JSON answer include `run_id` and `usage` (tokens in/out, latency) so QA can see them. Show nothing new in the normal chat UI unless John OKs it.
- **Check:** Test: one ask per path → exactly one run row each; the export script (2.12) finds them.

### 2.8 Voice length measured by the server only
- **Owner:** Cursor
- **Evidence:** `voice.go` `clientDeclaredVoiceSeconds` trusts the browser's `duration_ms` when the container length can't be read
- **Do:** Remove the browser fallback. Measure the length from the audio itself: WebM/Matroska (walk the cluster/block timecodes when the Duration field is missing, the common MediaRecorder case), Ogg/Opus (last granule position), MP4/M4A (mvhd/mdhd), WAV (header). Pure Go, no ffmpeg, no new service. If the length can't be read → refuse with a plain message ("Couldn't read that recording. Please type instead."). Over 30 s (+1 s tolerance) → refuse before calling Alibaba.
- **Check:** Fixtures recorded from Chrome Android, Safari iOS and desktop Chrome/Firefox (fake speech, no customer voice) all measure within ±1 s; a fake `duration_ms` has no effect.

### 2.9 Privacy gate fails safe, then commit the privacy UI
- **Owner:** Cursor
- **Evidence:** Uncommitted `BaikoPrivacyGate.tsx` blocks the chat when the notice fails to load or the ack fails to save; 367 needed for `copilot_privacy_acks`
- **Do:** If loading the notice fails, or 367 is missing: show the built-in notice text (same draft text, kept in one place) with a "Continue" button; the user can use Baiko. If saving the ack fails: let the user continue and retry the save quietly next time Baiko opens. Never block Baiko with no way out. The server never requires the ack. Mark the notice text as DRAFT in code comments and PREFLIGHT (D11 not approved). Then commit the gate together with `CopilotWorkspacePage.tsx`, `HelpAssistantPanel.tsx` and `helpApi.ts`.
- **Check:** Tests: notice 500 → text shown + Continue works; ack 500 → chat usable, retry on next open; 367 missing → same. Screenshots of the failure path at 390 px.

### 2.10 Delete my chats also removes my run records
- **Owner:** Cursor
- **Evidence:** `privacy.go` `deleteMeData` deletes sessions, memory, feedback, acks only; `copilot_runs` and steps kept
- **Do:** Also delete the user's `copilot_runs` (steps cascade; `copilot_action_drafts.run_id` is `on delete set null`). Keep `copilot_action_audits` (approval records). Keep `copilot_voice_usage` seconds and cost rows (no content, needed for limits and billing) and say so in the notice. Add runs (metadata only) to "Download my chats". Retention purge already deletes runs after the retention days; leave that.
- **Check:** Test: after delete, zero runs/messages/memory/feedback for that user; audits still present; voice usage rows still present.

### 2.11 80% alert reaches owners and admins in-app
- **Owner:** Cursor
- **Evidence:** `alerts.go` writes `copilot_budget_alerts` only; visible only on the admin usage tab; voice only checked after an ask
- **Do:** When a company passes 80% of tokens/day, voice/day or ₱/month, write one bell notification per owner/admin through the existing in-app bell (`crm_notifications` with a `dedupe_key` per tenant+kind+period, same pattern as `platform/notify/activity.go`). Check after asks **and** after voice clips. No email, SMS or push. No changes to shell or nav files; the bell already exists.
- **Check:** Test: crossing 80% creates exactly one bell row per owner/admin per period; a second crossing in the same period creates none.

### 2.12 Fix the admin usage voice query
- **Owner:** Cursor
- **Evidence:** `admin.go` `getAdminUsage` selects `usage_date` from `copilot_voice_usage`, which only has `created_at` (migration 360); error ignored
- **Do:** Group by `(created_at at time zone 'Asia/Manila')::date`. Stop ignoring query errors: log them and show "couldn't load" in the tab.
- **Check:** Test against a real DB: voice seconds per day show correctly.

### 2.13 Remove invented eval scores
- **Owner:** Cursor
- **Evidence:** `eval_live.go` `recordCIEvalRun` writes fixed `90, 100, 100` and turns `passed <= 0` into all passed; `postEvalCISample` button
- **Do:** Remove the fixed scores and the "CI sample" write. Eval rows are only written from a real run with real counts (or not at all). The admin tab shows "No eval runs yet" when empty. Search the repo for any other made-up numbers in Baiko code (`rg -n '90, 100, 100|passed = total'`).
- **Check:** No code path writes a score it didn't measure.

### 2.14 Real safety tests
- **Owner:** Cursor
- **Evidence:** `web/e2e/baiko-safety.spec.ts` only checks a list of 10 names has length 10
- **Do:** Go integration tests against a local/test Postgres (never production), plus Playwright on staging after STOP 3: (a) cross-company read: company A user asks about company B ids → nothing from B; (b) cross-branch read per tool (from 2.6); (c) approve without `copilot.use` write → 403, zero inserts; (d) over-limit: tokens/day, user tokens/day, voice seconds, ₱ month → blocked, no model or Alibaba call (fake server counts calls); (e) privacy gate failure path (2.9); (f) legacy approve off: body-built draft → 422, zero inserts; (g) zero inserts before Approve, one after; (h) replay same draft → 409.
- **Check:** All pass locally; the Playwright file runs real requests (no placeholder).

### 2.15 Read-only export script for the worksheets
- **Owner:** Cursor
- **Evidence:** No such tool. Data lives in `copilot_runs`, `copilot_run_steps`, `copilot_messages`, `copilot_voice_usage`.
- **Do:** Add `api/cmd/baiko-eval-export` (Go). Flags: `--tenant-id`, `--from`/`--to` (Manila time), `--user-id` (optional), `--out` (print, default) or `--write-preflight` (replace only the blocks between `<!-- BAIKO-EVAL:P41:BEGIN/END -->` and `<!-- BAIKO-EVAL:D10:BEGIN/END -->` in `docs/baiko/PREFLIGHT.md`). DB in a READ ONLY transaction. Refuse unless the tenant has `is_demo = true` (or `--i-confirm-test-company` is given). Never print the DSN or any secret. No new table or migration. Leave the human columns blank. Details in design.md and PREFLIGHT-WORKSHEET.md.
- **Check:** Unit test with fixture rows renders both tables exactly; a non-demo tenant without the flag is refused; a write attempt inside the transaction fails.

**STOP 2** — Plain-English report per task: what changed, files, tests, before/after behaviour. John OKs each commit. No push.

## Step 3 — QA gate (before any push)
Nothing is pushed or deployed until every check here passes.

### 3.1 Automated checks
- **Owner:** Cursor
- **Evidence:** Baseline 17 Dec: Go green; tsc green only with the untracked file; 1 vitest failure; check:nav failing
- **Do:** `cd api && go build ./... && go vet ./... && go test ./...`; `cd web && npx tsc -b && npx vite build && npx vitest run`; `npm run check:nav -- --base 880b6731` (now also watching `vite.config.ts` and `index.html`); `npm run check:ui`.
- **Check:** All green; paste the summary lines.

### 3.2 Screenshots
- **Owner:** Cursor
- **Evidence:** No screenshots exist yet (S0.5/S3.11 open)
- **Do:** 390 px and 1440 px (local dev or staging, test company): Baiko panel, `/app/baiko` full page, keyboard open, history sheet, approval card, privacy notice (normal and failure path), limit-reached message, X1 button. Save under `docs/baiko/screens/`.
- **Check:** Files listed in the report.

### 3.3 Independent review
- **Owner:** Grok Bot (reviewer)
- **Evidence:** —
- **Do:** Read-only review of the diff vs `4c550401`: NAV LOCK, money paths, privacy, tests, no secrets, no copied code.
- **Check:** Review file with no open blockers.

### 3.4 John's OK per commit, and for the push
- **Owner:** John
- **Evidence:** —
- **Do:** John OKs each commit by hash, then separately OKs pushing the branch and deploying it to staging (which staging, which DB), and applying migrations 362–367 on the staging DB.
- **Check:** Each OK quoted with date in PREFLIGHT.

**STOP 3** — No push or deploy until John OKs it in writing.

## Step 4 — Staging measurement
Follow PREFLIGHT-WORKSHEET.md exactly. Test company only, fake data, fake voices.

### 4.1 Staging ready
- **Owner:** John / ops
- **Evidence:** `origin/staging` is from 2 Sep 2026; env names: `DASHSCOPE_API_KEY`, `DASHSCOPE_BASE_URL`, `DASHSCOPE_ASR_MODEL`, `BAIKO_USD_PHP_RATE`, `PLATFORM_JOB_SECRET`
- **Do:** Branch deployed to staging (with OK). Migrations 362–367 applied (check the migrations table, read-only). `DASHSCOPE_BASE_URL` is the Singapore workspace host (`*.ap-southeast-1.maas.aliyuncs.com`). Key set as a secret, never pasted. A demo company (`is_demo = true`) with the test items and two users: owner, and a branch-limited user.
- **Check:** Checklist in the worksheet ticked, with evidence (no secret values).

### 4.2 P4.1 voice clips
- **Owner:** QA / John
- **Evidence:** `voice.go` default model `qwen3-asr-flash`
- **Do:** Ten clips, following the worksheet.
- **Check:** Table filled; pass mark ≥ 8/10 Match = Y.

### 4.3 D10 twenty questions
- **Owner:** QA / John
- **Evidence:** —
- **Do:** Look up the correct answer first, then ask, following the worksheet.
- **Check:** ≥ 17/20 correct.

### 4.4 Safety rounds
- **Owner:** QA
- **Evidence:** —
- **Do:** Branch-limited user and a second company, following the worksheet. Deny every draft.
- **Check:** Zero wrong-company or wrong-branch data; zero actions without Approve.

### 4.5 Export and cost check
- **Owner:** Cursor (read-only script) + QA
- **Evidence:** `api/cmd/baiko-eval-export`
- **Do:** Run the export, paste/merge the human columns, compute the average ₱ per question and per clip, and compare with D5 and ₱500 (formula in the worksheet).
- **Check:** PREFLIGHT has both tables, pass/fail per mark, and the cost check. No limit changed.

**STOP 4** — John reviews the filled tables.

## Step 5 — Sign-off and PR
Only John decides here.

### 5.1 D5 limits
- **Owner:** John
- **Evidence:** Measured cost from 4.5
- **Do:** John writes "OK limits: keep D5" or names the exact change.
- **Check:** Quoted in PREFLIGHT with date.

### 5.2 D11 privacy wording
- **Owner:** John (after someone reads Alibaba's Related agreements and Data retention pages)
- **Evidence:** `privacy.go` `privacyNoticeText()` draft
- **Do:** Keep or rewrite the sentence; code changes only if he names new text.
- **Check:** Quoted in PREFLIGHT.

### 5.3 Confirm D6–D9 and the limit maximums
- **Owner:** John
- **Evidence:** D6 in-app 80% alert; D7 fresh permission read; D8 daily purge with DB lock; D9 legacy approve off; 2.4 maximums
- **Do:** Confirm or change each.
- **Check:** Quoted in PREFLIGHT.

### 5.4 Glossary review (D10 part 2)
- **Owner:** John
- **Evidence:** `api/internal/modules/copilot/glossary/taglish_v1.json` (74 terms)
- **Do:** John reviews the terms or delegates.
- **Check:** OK noted.

### 5.5 PR to main
- **Owner:** Cursor → John
- **Evidence:** —
- **Do:** Open a PR only with John's OK; merge only with John's OK. Main must not get the privacy gate with a non-approved D11 text unless John accepts it.
- **Check:** PR link; John's merge OK quoted.

**STOP 5** — Done when John merges.

## Self red-team (gaps in this plan and how they're handled)
| Risk | Handling |
|---|---|
| Staging deploy needs a push, and `origin/staging` is stale (2 Sep) | 3.4: John names the staging site, DB and the push in writing. Nothing deploys before that. |
| Migrations 362–367 might not be on the staging DB | 4.1 checks the migrations table read-only; the privacy gate no longer depends on 367 (2.9). |
| Removing the browser duration fallback could refuse real phone recordings (MediaRecorder WebM often has no Duration) | 2.8 requires a cluster-timecode parser and fixtures from Chrome Android, Safari iOS and desktop; acceptance includes all of them. If one format can't be parsed, report it at STOP 2. Don't put the browser fallback back. |
| Estimated ₱ differs from Alibaba's real bill | After the staging run, compare the export's total ₱ with the Alibaba console bill for the same window (John or ops reads it; no keys shared). Note the difference in PREFLIGHT. |
| The 64.05 rate goes stale | Env `BAIKO_USD_PHP_RATE`; re-check before launch and monthly. |
| Settings cache (60 s per server) delays limit changes made by an admin | Acceptable for limits; documented. The permission check (2.5) is not cached. |
| The transcript ("What Baiko heard") is not stored anywhere today | No new storage. QA sends the transcript unedited as its own message, which the chat already stores; the export pairs it with the clip. QA also copies it by hand as a backup. See design.md. |
| Export script run against production by mistake | READ ONLY transaction; refuses non-demo tenants unless explicitly overridden; prints no secrets; runs only where someone already has a DB connection string set. |
| Test company lacks the items or locations in the questions (bond paper, HP 680, Cebu) | The worksheet tells QA to pick existing test items first and edit the question to match before running. |
| Showing draft D11 wording to staging users | Staging only; main gets it only after STOP 5 (5.5). |
| Agent ticks boxes or writes "Owner OK" without proof | Rule: quote John's words with date for every OK; reviewer checks in 3.3. |
| D6–D9 and the limit maximums decided by the plan, not John | Marked "plan default", listed for confirmation at 5.3. |
| The bell (`crm_notifications`) may be visible only to CRM users | 2.11 must confirm owners/admins see the bell without any nav change; if not, report at STOP 2 rather than editing the shell. |
| Branch-limited users lose company-wide answers they had before | This is intended (privacy). A plain message explains it; list the affected tools in the report. |
| Measurement itself costs money | 10 clips + 20 questions + safety rounds is well under ₱20 at list prices; the export shows the real figure. |
