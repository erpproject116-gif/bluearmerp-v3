# Tasks — baiko-gap-fixes

<!-- nav-keep-as-is -->
Checked against BluearmERP `main` @ `4c550401` (PR #215) on 16 Dec 2026, Asia/Manila. Highest migration on that commit: `361_copilot_voice_enabled_default.sql`, so the next free number is **362**. Re-check with `ls api/migrations | sort | tail -3` before writing any migration, and shift every number below if main has moved.

**Rules for every task.** Nothing is edited until John says "go" for the step. No commit, push or merge without John's OK for that exact commit. Forward commits only. NAV LOCK holds (see MASTER-CURSOR-PROMPT.md §0). Tick a box only when the acceptance check has been run and passed; if a task is only partly done, leave it unticked and write "partial: …" after it. Every migration gets `set local lock_timeout` and a matching `api/migrations/rollback/NNN_name.down.sql`.

**Task format.** *Files* = what it touches (NEW / MOD). *Needs* = tasks that must be done first. *Check* = the test or proof that shows the fix works. *Gaps* = IDs from the gap table at the bottom.

Short names used below: `cp/` = `api/internal/modules/copilot/`, `ha/` = `api/internal/modules/helpassistant/`, `web-ha/` = `web/src/modules/help-assistant/`.

---

## Step 0 — Confirm before building (read-only, no edits)

- [ ] **S0.1** Record John's decisions. Answered 16 Dec 2026: D1 voice stays on, recording only when the user presses the mic; D2/D3 floating buttons and their modals must be mobile responsive and not break UI/UX (check, don't revert); D4 version 1 decisions confirmed (read from "Confirm on 1 decisions"); D5 daily and monthly limits confirmed. Still ask D6–D13 and write every answer, word for word with date, into the report.
  *Files:* none (report only). *Needs:* —. *Check:* every D-item has "John said: …" or "still open". *Gaps:* G01, G31, G32, G25.
- [ ] **S0.2** Check production and staging `DASHSCOPE_BASE_URL` region (Singapore workspace `https://{workspace-id}.ap-southeast-1.maas.aliyuncs.com/compatible-mode/v1`, see `docs/runbooks/dashscope-rfq-ai.md`). Also confirm the voice call in `cp/voice.go` `transcribeWithDashScope` uses the same base URL. Report only the host's region part, never the key.
  *Files:* none. *Needs:* John or ops gives access. *Check:* report says "prod: Singapore / not Singapore / unknown" with how it was checked. *Gaps:* G29.
- [ ] **S0.3** Check whether migrations 358, 359, 360 and 361 are applied in staging and production (the migrations table, read-only). Record whether 361 is applied; John decided voice stays on (D1), so no migration turns it off.
  *Files:* none. *Check:* table in report: env × migration → applied yes/no. *Gaps:* G30.
- [ ] **S0.4** Finish the old preflight items: record whether crm and finance expose create functions (`createFollowUpFromDraft`, `createRecurringFromDraft` in `cp/actions.go` already write — say which module code they call); run the DashScope tool-calling spike with a staging key and no customer data (Blocker B3); run `npx playwright test e2e/copilot-seeds.spec.ts` if John provides staging sign-in (never print the password).
  *Files:* MOD `docs/baiko/PREFLIGHT.md` (only after "go"). *Check:* PREFLIGHT has three dated results, each "passed / failed / not run, because …". *Gaps:* G26, G27, G28.
- [ ] **S0.5** Take "before" screenshots of Baiko at 390 px and 1440 px (panel and `/app/baiko`, empty, long history, keyboard open, approval card) on staging or local dev. These are the baseline for Step 3.
  *Files:* NEW `docs/baiko/screens/before/*.png` (after "go"). *Check:* screenshots exist and are listed in the report. *Gaps:* G56.
- [ ] **STOP 0** — John answers the decisions and says "go" for Step 1.

---

## Step 1 — Stop the money and privacy risks

- [ ] **S1.1 Voice stays on, and only the user's mic button starts recording** (John's D1 answer, 16 Dec 2026: "turn the voice on, but let the end-user push the button to make it work"). Keep `voice_enabled` default true (migration 361) and `defaultSettings()` `VoiceEnabled: true`. Do **not** write a migration that turns voice off. Check that recording starts only from a press on the mic button in `CopilotWorkspacePage.tsx` and `HelpAssistantPanel.tsx` (`voice.toggleRecording`), and never on page load, panel open, focus, a timer, a wake word or any automatic trigger. The microphone permission is asked only after that press. An admin can still turn voice off per company later (P3.1), and the voice limits from S1.3 always apply.
  *Files:* check `web-ha/baikoVoice.ts`, `web-ha/CopilotWorkspacePage.tsx`, `web-ha/HelpAssistantPanel.tsx`, `cp/settings.go`; change only if an automatic start is found, inside Baiko files. *Needs:* S0.1 (D1 answered). *Check:* web test: opening the panel and `/app/baiko` never calls `getUserMedia`; pressing the mic does, once; a tenant with no settings row gets `voice_enabled=true` but no recording until the press. Record John's decision in PREFLIGHT. *Gaps:* G01, G57.
- [ ] **S1.2 Settings fail safe.** `LoadSettings` falls back to `defaultSettings()` on any DB error and on a missing row. Make the fallback safe: voice on (John's D1 answer) but limited by S1.3, legacy approve off, masking `contacts`, and do not cache a DB-error result for 60 s. Also seed a `copilot_settings` row for every existing tenant (no seeding insert exists on 4c550401).
  *Files:* MOD `cp/settings.go`; NEW `363_copilot_settings_seed_and_limits.sql` (+ rollback). *Needs:* S1.1. *Check:* unit test with a failing pool returns the safe defaults and is not cached; count of tenants without a settings row = 0 after migrate. *Gaps:* G57.
- [ ] **S1.3 Real voice limits.** Add default limits so blank never means unlimited: per company and per user per day in voice seconds (the starting numbers John confirmed in D5, until S4.6 measures). Treat NULL as "use the default", not "no limit". Count voice cost into the company peso budget (S1.7).
  *Files:* MOD migration 363 (column defaults), `cp/settings.go`, `cp/voice.go` (lines ~90–105). *Needs:* S1.2. *Check:* Go test: with NULL limits, the (default+1)th second is refused with a plain message and typing still works; with a DB error the endpoint refuses (fail closed, already true — keep the test). *Gaps:* G02.
- [ ] **S1.4 Server measures clip length.** Replace `estimateVoiceSeconds` (byte-size guess) with a real duration read from the container (webm/ogg/opus, mp4/m4a, wav headers) using a small pure-Go parser or a vetted Go library (check licence; no ffmpeg shell-out, no new service). Reject clips over 30 s (plus a small tolerance) **before** calling Alibaba; reject clips where duration can't be read; lower `maxVoiceBytes` to fit about 30 s of the supported formats. Reject silent clips (very low energy, if decodable) before Alibaba.
  *Files:* MOD `cp/voice.go`, `cp/voice_test.go`; NEW `cp/voice_duration.go` + test fixtures (synthetic tones/silence, no real voices). *Needs:* —. *Check:* tests: 31 s clip → 400 and the fake Alibaba server gets 0 calls; 10 s clip → recorded seconds 10±1; silent clip → 400, 0 calls; unreadable → 400. *Gaps:* G03.
- [ ] **S1.5 Token cap fails closed.** `ha/usage.go` `checkDailyCap` returns nil on any DB error and when there is no row. Change: DB error → block the model call (return a cap/limit error); no row → 0 used (allowed). Callers fall back to the keyword path / record tables with a plain notice.
  *Files:* MOD `ha/usage.go`, callers in `ha/compose.go`, `cp/ask.go`. *Needs:* —. *Check:* Go test with a broken pool: no DashScope call (fake server count 0) and the response says Baiko's AI is paused, tables still show. *Gaps:* G06.
- [ ] **S1.6 Manila days.** `checkDailyCap` and `recordUsage` use `time.Now().UTC()`. Use Asia/Manila for the usage day everywhere (tokens and voice already use Manila in `voiceSecondsToday`). Note in the report that the day of the switch splits one day's count.
  *Files:* MOD `ha/usage.go`. *Check:* test with a fixed clock at 23:30 UTC (07:30 Manila) writes to the Manila date. *Gaps:* G07.
- [ ] **S1.7 Enforce budgets.** Enforce `daily_token_budget` from `copilot_settings` (today only the env cap `COPILOT_DAILY_TOKEN_CAP` is used). Add per-user daily token limit and per-company monthly peso budget (new columns in 363 plus a per-user daily usage table). Peso cost = tokens × model price table (config, with the USD→PHP rate as a setting, prices from COST-PLAN, re-checked). When a limit is hit or the check errors: no model call, plain notice, record tables still work (C5).
  *Files:* MOD migration 363, `cp/settings.go`, `ha/usage.go`; NEW `cp/budget.go`, `cp/budget_test.go`, `cp/pricing.go`. *Needs:* S1.5, S1.6. *Check:* table-driven tests for company day, user day, company month, check error — each blocks the model (fake DashScope count 0). *Gaps:* G08, G09.
- [ ] **S1.8 Shared rate limit.** `cp/ratelimit.go` keeps buckets in process memory (`copilotRates` map). Move ask/approve/voice rate counts to Postgres (fixed window table, upsert with increment) so every API server shares one count. Fail closed for ask/voice; for approve, fail closed too (the user can retry).
  *Files:* MOD `cp/ratelimit.go`; NEW `364_copilot_rate_windows.sql` (+ rollback). *Check:* test with two limiter instances on one DB: combined count stops at the limit; DB error → refused. *Gaps:* G10.
- [ ] **S1.9 Wire masking and fencing.** Call `MaskText(settings.MaskingLevel, …)` on everything sent to DashScope (user question, tool results JSON, file excerpts, page facts, history) and wrap file text, notes, emails, names and tool data in `FenceUntrusted`. Do it at one choke point just before the request (e.g. a wrapper around `cfg.NewDashScopeClient()` calls in `cp/ask.go` `summarizeTools` and in `ha/compose.go`) so no path can skip it. Make the `names` level actually mask customer/supplier/person names (from the tool rows, not guessing). Server still looks up real records with real ids.
  *Files:* MOD `cp/mask.go`, `cp/ask.go`, `ha/compose.go`, any other DashScope caller (grep `NewDashScopeClient`); NEW `cp/mask_capture_test.go`. *Check:* capture test with a fake DashScope server: bodies contain no seeded phone/email/TIN/bank number at `contacts`, no seeded names at `names`, and file text sits inside fence markers; grep shows no DashScope call outside the choke point. *Gaps:* G12, G13, G14.
- [ ] **STOP 1** — report: changes, test output, migrations with rollbacks, before/after behaviour in plain words, proposed commit message(s). Wait for John's OK to commit and "go" for Step 2.

---

## Step 2 — Finish Phase 0 safety

- [ ] **S2.1 Enforce `copilot.use`.** `cp/access.go` `allowCopilotApprove` ends with `return true`. The comment says sessions must reload after migration 359. First check how `TenantUser.permissions` is loaded (per request from DB, or from the session/token) and write the answer in the report. Then: require `copilot.use` write for approve and read for ask/voice/tools (owners and platform superadmins still pass); if sessions are stale, either look the permission up from the DB for copilot routes or show "Please sign in again" — per D7.
  *Files:* MOD `cp/access.go`, `cp/routes.go` (guard on every copilot route). *Check:* tests: user without `copilot.use` → 403 on ask, tools/run, voice, approve; owner passes; role with read but not write can ask but not approve. *Gaps:* G15.
- [ ] **S2.2 Per-draft idempotency.** The idempotency lookup in `cp/drafts.go` `markDraftApproved` and the `unique (tenant_id, idempotency_key)` in 358 are company-wide. Scope the key to the draft (draft id + key) with a forward migration.
  *Files:* MOD `cp/drafts.go`; NEW `365_copilot_draft_idempotency.sql` (+ rollback). *Check:* test: same key on two different drafts → both run once; same draft approved twice → one write, second returns the first result. *Gaps:* G17.
- [ ] **S2.3 Approve re-checks the records.** In `executeApprovedDraft` (`cp/actions.go`), for every record id in the payload (customer, item, document, branch) re-check tenant, owner rules and branch scope with `datascope.ApplyUserScopesSQL` / the module's own access check before running. Any miss → 403, audit outcome `denied_scope`.
  *Files:* MOD `cp/actions.go`; NEW `cp/approve_scope_test.go`. *Needs:* S2.1. *Check:* tests: draft with another tenant's id → 403; another branch's id for a branch-limited user → 403; own ids → OK. *Gaps:* G18.
- [ ] **S2.4 Branch scope beyond find_stock.** Only `find_stock` (`cp/tools.go` ~L186) applies datascope. Go through every branch-sensitive tool in `runTool` (list_overdue_ar, crm_follow_ups, list_upcoming_bookings, lookup_entities, smart_notifications, recommend_items, compare_pricing, the draft_* tools) and the entity search; apply the same scope the screens use. Record per tool "scoped / not branch data" in the report.
  *Files:* MOD `cp/tools.go`, `cp/entities.go`. *Check:* branch-isolation test per tool: user limited to branch A gets no branch-B rows. *Gaps:* G20.
- [ ] **S2.5 `/tools/run` through a registry.** Add a small Go registry (name, schema, permission, risk, branch flag) wrapping the existing tools; `postRunTool` and the ask path call tools only through it. This is the start of P1.2 — keep it minimal now and extend in P1.
  *Files:* NEW `cp/registry.go`, `cp/registry_test.go`; MOD `cp/tools.go`, `cp/routes.go`. *Check:* test: unknown tool → 400; tool without permission → denied; grep shows no direct `runTool(` call from handlers. *Gaps:* G19.
- [ ] **S2.6 Write run records.** Every ask writes `copilot_runs` (mode, status, model, prompt_version, glossary/registry version, tokens, latency, masking_level) and `copilot_run_steps` (tool, masked args, ok/denied/error, rows, latency); drafts get `run_id`; audits get model and prompt_version. Add est. cost columns (S2.7). Audit/run write failures are logged, never shown with personal data.
  *Files:* NEW `cp/runs.go`, `cp/runs_test.go`; MOD `cp/ask.go`, `cp/actions.go`, `cp/drafts.go`, `ha/compose.go`. *Check:* integration test: one ask → 1 run + N steps with model and prompt_version set; approve audit row has model and prompt_version. *Gaps:* G21.
- [ ] **S2.7 Cost per run and 80% alert (C7, V7).** Add `est_cost_php` (and USD) to runs/steps and voice usage; sum into daily/monthly usage. When a company passes 80% of any limit (tokens/day, ₱/month, voice/day), notify company admins in-app once per period (D6). No email, no outside channel.
  *Files:* NEW `366_copilot_cost_tracking.sql` (+ rollback), `cp/alerts.go`; MOD `cp/budget.go`, `cp/voice.go`, `cp/runs.go`. *Needs:* S1.7, S2.6. *Check:* test: crossing 80% creates exactly one alert per period; voice clip records seconds, model and ₱. *Gaps:* G05, G11.
- [ ] **S2.8 Retention job that can actually run.** `POST /copilot/jobs/purge-old` sits inside the signed-in router (`copilot.RegisterRoutes(protected, pool)`, `cmd/server/main.go` ~L217), so a scheduler with only the job secret can't reach it. Move it to a job route like `billing.RegisterJobRoutes(api, …)` (~L134, `/platform/jobs/…`) with `PLATFORM_JOB_SECRET`, and set up the schedule (D8: in-process daily ticker with a Postgres advisory lock, or an ECS scheduled task). Add `copilot_voice_usage`, `copilot_run_steps` (if not cascaded) and per-user usage rows to the purge; audits stay.
  *Files:* MOD `cp/retention_purge.go`, `cp/routes.go`, `api/cmd/server/main.go` (one line, job router only — not NAV), scheduler config per D8. *Check:* test: job route works with secret and no user, 401 without; old voice rows purged, audits kept; report shows where the schedule lives. *Gaps:* G22.
- [ ] **S2.9 Legacy browser-built approve off.** `legacy_body_approve_enabled` defaults to TRUE (358, `defaultSettings()`), so `/actions/approve` still accepts a draft built in the browser (`cp/actions.go` ~L76). After S2.10 proves stored drafts in staging: forward migration sets the default and all rows to false; Go default false; the web client always sends `draft_id`. Keep the flag for one release as a kill switch.
  *Files:* NEW `367_copilot_legacy_approve_off.sql` (+ rollback); MOD `cp/settings.go`, `cp/actions.go`, `web-ha/helpApi.ts`, `web/src/shared/copilotApproveHandoff.ts` if it posts bodies. *Needs:* S2.10 green, D-item D9. *Check:* test: body-only approve → 400/410; draft_id approve works; e2e seeds still pass. *Gaps:* G16.
- [ ] **S2.10 Safety tests.** Add Go integration tests and one Playwright spec for: forged approve payload, replay (same draft twice), expired draft, denied then approved, other tenant's draft id, branch isolation per tool, foreign `session_id` ignored (session tampering), masked capture (from S1.9), prompt-injection text in a file stays fenced and can't trigger a draft, and **zero inserts before Approve / one after / replay = one**.
  *Files:* NEW `cp/safety_integration_test.go`, `web/e2e/baiko-safety.spec.ts`. *Check:* all pass; test names listed in the report. *Gaps:* G23, G55.
- [ ] **S2.11 Make the NAV check real.** `web/scripts/check-nav-unchanged.mjs` compares with `origin/main`, which equals HEAD after a merge, so it proves nothing. Add a `--base <commit>` option (default: merge-base with main) and use the fixed base `880b6731` for this change's reports. This is a script under `web/scripts`, not a nav file.
  *Files:* MOD `web/scripts/check-nav-unchanged.mjs`. *Check:* running it against 880b6731 prints the real diff list (expected empty for locked paths). *Gaps:* G59.
- [ ] **S2.12 Truthful status docs.** Repo `openspec/changes/baiko-agent-v2/tasks.md` ticks 0.7, 0.9, 0.10, 0.12, 0.13, 0.14, 0.16, 0.18, 0.19 that are only partly done. Untick them (or mark "partial: …") until this change finishes them. Rewrite `docs/baiko/PREFLIGHT.md` "Decisions (treated as confirmed…)" to "Recommendations — confirmed by John on <date>: …" using only John's recorded answers from S0.1.
  *Files:* MOD both. *Needs:* S0.1. *Check:* each ticked line in the repo tasks.md matches a passing check; PREFLIGHT quotes John's answers. *Gaps:* G24, G25.
- [ ] **S2.13 Shared files: check floating buttons and their modals on phone.** John's answer (D2/D3, 16 Dec 2026): "The modals on floating buttons should be mobile responsive and should not break the UI/UX." Keep `web/src/shared/FloatingActionDock.tsx` (c7ee8b95) and `web/src/shared/SpreadsheetGrid.tsx` (f1d0f19c); do not revert. Check both at 360, 390 and 430 px and on desktop: floating buttons stay reachable and don't cover Send, save buttons or form fields; modals fit the screen, scroll inside, keep their buttons visible above the keyboard and safe area, close properly, and don't sit under or over other layers wrongly. List every break with a screenshot. Any fix is the smallest scoped change to that shared file, shown to John with before/after screenshots, and needs his OK before commit because these are shared files.
  *Files:* the named shared file only. *Needs:* D2/D3 answer. *Check:* 390 px screenshots of three busy modals (e.g. sales order, item, customer) before/after; `SpreadsheetGrid.test.ts` green. *Gaps:* G31, G32.
- [ ] **STOP 2 (= STOP P0)** — John reviews the Phase 0 report (diff summary, tests, screenshots) and OKs commits.

---

## Step 3 — Phone and PWA fixes inside Baiko content (no NAV change)

Design targets: `mockups/05-phone-clarify`, `06-phone-approval-card`, `07-phone-history-sheet`, `08-phone-attach-camera`, `10-phone-empty-briefing`, `11-desktop-states` from the original package (`baiko-agent-plan/mockups/`). Only these files: `web-ha/CopilotWorkspacePage.tsx`, `HelpAssistantPanel.tsx`, `HelpChatThread.tsx`, `HelpResultCard.tsx`, `baikoVoice.ts`, `helpAssistantContext.tsx` (state only, see S3.3) and new files under `web-ha/`. Scoped CSS under `.baiko-root` only.

- [ ] **S3.1 Height and sticky composer.** `CopilotWorkspacePage.tsx` L65 uses `h-[calc(100vh-3.5rem)]`. Use `100dvh` with the `100vh` fallback; composer sticky at the bottom with `padding-bottom: max(0.75rem, env(safe-area-inset-bottom))`; keep it above the on-screen keyboard (`visualViewport` resize, scoped to Baiko).
  *Check:* 390×844 screenshots: empty, long chat, keyboard open — Send visible in all. *Gaps:* G39.
- [ ] **S3.2 History as a bottom sheet on phone.** On < md, show chat first; "History" button opens a bottom sheet (mockup 07) with 44 px rows; keep the side column from md up.
  *Check:* screenshot with 30 chats: chat and composer stay on screen. *Gaps:* G40.
- [ ] **S3.3 Stop forcing history open.** `CopilotWorkspacePage.tsx` L37 calls `a.setSessionsOpen(true)` on the shared assistant, so the panel later opens with history covering the chat. Use page-local state for the full page and leave the panel's state alone.
  *Check:* open /app/baiko, go back, open panel on phone → chat shows first (unit test on the state + screenshot). *Gaps:* G41.
- [ ] **S3.4 Panel: "Open full page", handle, dialog.** Show "Open full page" on phone (today "Full page" ~L379 is hidden on compact). Add a grab handle + swipe-down to close; `role="dialog" aria-modal="true"` with a label; focus moves in on open, stays inside (focus trap), returns to the opener on close; Escape closes.
  *Check:* keyboard-only test (Tab cycles inside, Esc closes, focus returns); axe check has no dialog errors. *Gaps:* G42, G44.
- [ ] **S3.5 44 px targets, bigger text.** Header icons, New chat, history rows, delete, attach, mic, Send, chips, Approve/Deny ≥ 44×44 px. Approve/Deny full width and stacked on phone (mockup 06; today `px-2 py-1 text-xs` in `HelpChatThread.tsx` ~L72–85). Minimum text 12–13 px; check `text-text-secondary` on slate-50 for 4.5:1.
  *Check:* a unit/DOM test or Playwright measure of bounding boxes ≥ 44; contrast numbers in report. *Gaps:* G43, G48.
- [ ] **S3.6 Labels and announcements.** `aria-label="Message Baiko"` on the textarea; "Attach file or photo" on "+"; real SVG icons (`aria-hidden`) with text labels in place of 🎙/⏹; one `aria-live="polite"` area for "Listening…", "Turning voice into text…", errors, and new answers. Plain placeholder (replace "@ menu · mic · Enter to send" with e.g. "Ask Baiko… (Enter to send)").
  *Check:* axe scan clean for these; screen-reader text listed in report. *Gaps:* G44, G45, G51.
- [ ] **S3.7 Voice: silence stop and countdown.** In `baikoVoice.ts` add auto-stop after ~3 s of silence (Web Audio level meter, local only) and a visible 30 s countdown; optional hold-to-talk. Mic hidden when `voice_enabled` is false (already from config — keep a test).
  *Check:* unit test with a fake audio stream: silence stops recording; 30 s hard stop. *Gaps:* G04.
- [ ] **S3.8 Take photo.** Separate "Take photo" option on phone: `accept="image/*" capture="environment"` (mockup 08); keep the existing file picker (`HelpAssistantPanel.tsx` ~L526).
  *Check:* DOM test for the second input; manual phone check noted as not verified if no device. *Gaps:* G46.
- [ ] **S3.9 Starter chips by role.** On phone, 4–6 large starter chips chosen by role/permissions in place of the long tile grid (mockup 10, without the briefing until P3.3). Desktop keeps the grid (no lost features).
  *Check:* screenshot per two roles. *Gaps:* G48.
- [ ] **S3.10 Offline and error states.** Offline banner (`navigator.onLine` + failed fetch), AI paused (budget/cap), Baiko off, denied, draft expired, voice failed — plain words, typing kept where possible (mockup 11).
  *Check:* Playwright with network offline and with mocked 402/403/503 responses shows each state. *Gaps:* G47.
- [ ] **S3.11 Screenshots and a11y pass.** 390 px and 1440 px screenshots next to the mockups, before/after (from S0.5); axe run on panel and full page.
  *Check:* images in `docs/baiko/screens/after/` and listed in the report; NAV check (S2.11) empty. *Gaps:* G56.
- [ ] **STOP 3** — John looks at the phone screenshots (ideally on his Xiaomi 14T) and OKs commits.

---

## Step 4 — Model cost savings (C1–C4, C8)

- [ ] **S4.1 Cheap model for summaries (C2).** `summarizeTools` (`cp/ask.go` ~L616) always uses `cfg.MediumModel` (qwen-plus). Use `cfg.SmallModel` (qwen-flash) for summaries; qwen-plus only for multi-step or drafting.
  *Check:* test asserts the model in the captured request; run record shows the model. *Gaps:* G34.
- [ ] **S4.2 Thinking off (C2).** Send the DashScope flag that turns thinking off on every request where the model supports it (check the current DashScope docs for the exact field; add it to `api/internal/platform/llm/types.go` / `dashscope/client.go`).
  *Check:* captured request has thinking off. *Gaps:* G34.
- [ ] **S4.3 Send less (C3).** Send only tools that fit the question and the user's permissions (registry from S2.5); totals and top rows only; trim history to last turns + summary; cut long file text.
  *Check:* test: a stock question sends ≤ N tool schemas; average request bytes before/after in report. *Gaps:* G35.
- [ ] **S4.4 Stable prompt start (C4).** Keep the fixed system instructions byte-identical at the start of every request (version them) so Alibaba's context cache can apply where supported; extend `cp/toolcache.go` keys with company, user and permission version.
  *Check:* test: two requests share an identical prefix; cache key includes permission version. *Gaps:* G36.
- [ ] **S4.5 Skip the model (C1).** Greetings and off-topic get a fixed reply with no model call; keyword path stays for simple lookups.
  *Check:* test: "hi" / "salamat" → 0 DashScope calls. *Gaps:* G38.
- [ ] **S4.6 Measure (C8).** On staging, run John's 20 real questions; record tokens, steps, model, ₱ per question and voice seconds for 10 sample clips (no customer recordings). Propose final default limits and write them in PREFLIGHT; replace the provisional numbers from D5 only after John OKs.
  *Needs:* John's 20 questions (D10), S2.6/S2.7. *Check:* table in PREFLIGHT. *Gaps:* G37.
- [ ] **STOP 4** — John OKs the measured limits.

---

## Phase 1 — Intelligence (from baiko-agent-v2, not started on 4c550401)

Each item keeps its original acceptance in `baiko-agent-plan/openspec/changes/baiko-agent-v2/tasks.md` and `specs/`. Files per `baiko-agent-plan/specs/FILE-MAP.md` (re-check against current main).

- [ ] **P1.1** llm types + DashScope tool calls (non-stream + stream) + 1 retry on 429/5xx. *Files:* `api/internal/platform/llm/types.go`, `api/internal/platform/dashscope/client.go`. *Needs:* S0.4 spike. *Check:* fake-server tests for tool_calls parse, stream, retry once.
- [ ] **P1.2** Full registry (all ~20 tools with schemas, permission, risk, branch flag), extending S2.5. *Check:* every tool has a schema test.
- [ ] **P1.3** Agent loop with budgets (4 steps, 6 for multi-step; ~12k tokens; 25 s/step, 60 s total) + keyword fallback; stops with a plain partial notice. *Files:* NEW `cp/agent.go`. *Needs:* P1.1, P1.2, S1.7. *Check:* tests for each budget stop.
- [ ] **P1.4** Read tools: customer_summary, sales_summary, top_debtors, low_stock, po_status, pending_approvals, item_price_history, document_lookup — via module code with datascope. *Check:* permission + branch test per tool.
- [ ] **P1.5** Company-data tools: cash_flow_summary, cash_position, purchases_summary, transactions_lookup, inventory_summary, bookkeeping_health, bi_report_summary, alerts_for_me (LEARNING-PLAN). *Check:* numbers match the matching screen for a seeded company.
- [ ] **P1.6** Memory: last 8 turns + rolling summary (uses `copilot_sessions.summary`), masked. *Check:* follow-up question test.
- [ ] **P1.7** `ask_user` clarify + ClarifyChips (mockup 05). *Check:* ambiguous question → chips, not a guess.
- [ ] **P1.8** Taglish glossary v1 (≥60 terms), reviewed by John (D10). *Check:* glossary file + John's OK noted.
- [ ] **P1.9** Answer checker + sources (every number traced to a tool row). *Check:* eval facts 100%.
- [ ] **P1.10** Structured draft args + reason + evidence, stored drafts only. *Check:* draft card shows reason and evidence.
- [ ] **P1.11** SSE ask + StepList, SourcesList, DraftCard, ClarifyChips in SolidJS, content-only (mockups 01, 02). *Check:* screenshots 1440/390.
- [ ] **P1.12** Page context provider (opt-in: SO, PO, invoice, customer detail), read from Baiko side only — no route files edited. *Check:* question on a SO page uses that SO.
- [ ] **P1.13** Eval suite v1 (≥150 cases incl. ≥40 Taglish, ≥20 injection) in CI against fake DashScope. *Check:* release bar tool ≥90%, facts 100%, safety 100%.
- [ ] **P1.14** Re-run S4.6 measurement with the agent loop; adjust limits only with John's OK.
- [ ] **STOP P1** — John tries his 20 questions on staging.

## Phase 2 — Self-learning (reviewed, never automatic)

- [ ] **P2.1** Feedback API + FeedbackBar on every answer and draft (mockup 09). *Check:* thumbs down with reason stored per run.
- [ ] **P2.2** Review queue tab inside the existing Help feedback admin page content (`ha/feedback_admin.go` + its web page; no new route) (mockup 04).
- [ ] **P2.3** Versioned prompts and glossary; runs record versions; one-click rollback.
- [ ] **P2.4** Memory items with confirm, view, delete; secret filter (no passwords, keys, bank numbers saved).
- [ ] **P2.5** Ranking vote dedupe + cap (`ha/ranking.go`).
- [ ] **P2.6** Live evals: small sample nightly, full set weekly, each with a token budget counted separately (C6); trend table.
- [ ] **P2.7** "Remember this?" suggested patterns; nothing saved without confirm; scoped by company and user.
- [ ] **P2.8** Company glossary and eval cases from that company's misses; never shared across companies (test).
- [ ] **P2.9** Monthly progress report per company (report only).
- [ ] **STOP P2** — John reviews the first weekly review session. Learning never changes budgets, limits, model rules or safety settings (test that the learning code has no write path to those settings).

## Phase 3 — Admin, privacy and briefing

- [ ] **P3.1** Admin settings tab + usage tab (by user/day/tool/model, tokens, voice seconds, ₱) + audit CSV, inside Help feedback admin content (mockup 03). Settings changes call `InvalidateSettingsCache` and are audited. Voice toggle and limits live here (V8). *Check:* admin-only; non-admin 403.
- [ ] **P3.2** First-use privacy notice (matches Alibaba Singapore terms once a person has read them — D11) + export/delete my Baiko data. *Check:* export contains only the user's data; delete keeps audits.
- [ ] **P3.3** Morning briefing in daily ops, built from DB queries; optional short model summary within budget (C6); push deep link to Baiko only if the existing push setup allows (mockup 10). *Check:* briefing works with the model off.
- [ ] **P3.4** Read-only anomaly hints with reasons (see `baiko-agent-plan/alerts/` — the polish plan there is a proposal, not approved).
- [ ] **STOP P3**

## Phase 4 — Remaining voice and phone work

- [ ] **P4.1** Voice preflight (4.3): which speech models the Singapore workspace offers; Tagalog/Taglish accuracy on 10 sample recordings with no customer data. *Check:* results table in PREFLIGHT. *Gaps:* G53.
- [ ] **P4.2** Voice tests (4.3e): limit cut, silent clip not sent, audio not on disk after success and failure, voice off hides button and endpoint refuses, limit reached keeps typing, network trace shows no direct browser call to Alibaba or Google (no `SpeechRecognition` in `web/src`). *Gaps:* G54.
- [ ] **P4.3** Voice shown on the usage tab with 80% alert (finishes 4.3d with P3.1). *Gaps:* G05.
- [ ] **P4.4** Final phone a11y pass after P1 UI (StepList, DraftCard, chips) at 390 px. 
- [ ] **STOP P4**

---

## Needs John's OK first (shared or locked parts — do nothing until he approves the exact change)

- [ ] **X1** Floating button: hide it on `/app/baiko` (or make it "Back to page") and show a Baiko icon + the word "Baiko" instead of "?" (`web/src/shared/FloatingActionDock.tsx` L262–267, `web-ha/helpAssistantContext.tsx` `obscured`). Shared global chrome. *Check:* 390 px: Send not covered. *Gaps:* G49.
- [ ] **X2** PWA manifest `shortcuts` entry "Baiko" → `/app/baiko`; optional `share_target` for photos/PDFs. `web/vite.config.ts` (manifest, `start_url: "/app/production"` stays). Locked file. *Gaps:* G50.
- [ ] **X3** Baiko entry in the phone bottom bar or header (shell — locked). *Gaps:* G49.
- [ ] **X4** SpreadsheetGrid app-wide phone sheet — kept and checked in S2.13; any fix needs John's OK. *Gaps:* G32.

## Optional, not Baiko scope (separate small change, needs John's OK)

- [ ] **O1** `web/src/routes/linkIntegrity.test.ts` fails on 3 links: `/app/purchase-order/purchase-orders/new` (`modules/buying/simple/BuyingHubSimpleView.tsx:17`, `modules/dashboard/simple/DashboardSimpleView.tsx:169`) and `/app/inventory/stock-movements/new` (`DashboardSimpleView.tsx:172`). Fix the links in the simple views to existing routes (do not edit `web/src/routes/**` — NAV LOCK). Failing since before 880b6731.
- [ ] **O2** `web/src/shared/requestWaste.guard.test.ts` "poller only toasts warning and critical" expects the text `n.severity !== "warning"` in `CrmNotificationPoller.tsx`, which now uses `const severe = n.severity === "warning" || n.severity === "critical"` (L111). Behaviour looks the same; update the guard to check the behaviour (or the new expression), not old text. Confirm with a small behaviour test.

---

## Acceptance for the whole change
- [ ] Go build/vet/test green; web `tsc` green; web unit tests green except O1/O2 if not done (named).
- [ ] `copilot-seeds.spec.ts` and `baiko-safety.spec.ts` green on staging.
- [ ] NAV check against 880b6731 empty for locked paths (S2.11).
- [ ] No DashScope request without masking and fencing (capture test).
- [ ] No model or voice call when any limit is hit or its check fails.
- [ ] Voice on (John's D1 decision), but recording starts only when the user presses the mic button. Voice limits always apply.

---

## Gap-to-task table

Source: `baiko-assessment-2026-12-16/ASSESSMENT.md` (A = assessment section). G57 and G59 were found while checking code for this plan.

| Gap | What is wrong (on 4c550401) | Source | Task(s) |
|---|---|---|---|
| G01 | Voice on for every company (migration 361, `defaultSettings` VoiceEnabled true) — John decided on 16 Dec to keep it on, recording only on the mic press; limits still required | A §1, §3, §7.1 | S0.1, S1.1 |
| G02 | Voice limits NULL by default = unlimited — breaks V6 | A P4 4.3b, §3 V6 | S1.3 |
| G03 | Clip length estimated from file size; 30 s only in browser; 3 MiB ≈ minutes | A 4.3b | S1.4 |
| G04 | No silence auto-stop | A 4.3a, §6.7 | S3.7 |
| G05 | No voice cost, usage tab or 80% alert | A 4.3d, V7 | S2.7, P4.3 |
| G06 | Daily token cap fails open on DB error | A 0.17, C5 | S1.5 |
| G07 | Cap counts UTC days | A 0.17 | S1.6 |
| G08 | `daily_token_budget` loaded, never enforced | A 0.17 | S1.7 |
| G09 | No per-user daily limit, no monthly ₱ budget | A 0.17 | S1.7 |
| G10 | Rate limit in memory per server | A 0.17 | S1.8 |
| G11 | No cost per run, no ₱, no 80% alert | A 0.17a, C7 | S2.7 |
| G12 | MaskText never called before DashScope | A 0.13, §7.3 | S1.9 |
| G13 | "names" level doesn't mask names | A 0.13 | S1.9 |
| G14 | FenceUntrusted never called | A 0.12 | S1.9 |
| G15 | `allowCopilotApprove` always true; copilot.use not enforced | A 0.14, §7.4 | S2.1 |
| G16 | Legacy browser-built approve on by default | A 0.7, §4 | S2.9 |
| G17 | Idempotency company-wide, not per draft | A 0.7 | S2.2 |
| G18 | No owner/tenant/branch re-check of payload ids on approve | A 0.8, §7.5 | S2.3 |
| G19 | No tool registry; /tools/run calls runTool directly | A 0.9 | S2.5, P1.2 |
| G20 | Branch scope only in find_stock | A 0.10, §7.5 | S2.4 |
| G21 | copilot_runs / run_steps never written; model, prompt_version empty | A 0.16 | S2.6 |
| G22 | Retention route behind sign-in, no scheduler; voice rows not purged | A 0.18 | S2.8 |
| G23 | Missing safety tests (forged, replay, expiry, branch, session, masked capture) | A 0.19 | S2.10 |
| G24 | Repo tasks.md ticks partly-done items | A §2, §7.6 | S2.12 |
| G25 | PREFLIGHT records decisions as confirmed | A §7.7 | S0.1, S2.12 |
| G26 | 0.3 crm/finance create functions not recorded | A P0 0.3 | S0.4 |
| G27 | 0.4 tool-calling spike not done (B3) | A P0 0.4 | S0.4 |
| G28 | 0.5 copilot-seeds baseline not run | A P0 0.5 | S0.4 |
| G29 | Production DASHSCOPE_BASE_URL region unknown | A §8 | S0.2 |
| G30 | Migrations 358–361 applied? unknown | A §8 | S0.3 |
| G31 | FloatingActionDock changed, no recorded OK | A §1, §4 | S0.1, S2.13 |
| G32 | SpreadsheetGrid app-wide phone sheet + z-index, no recorded OK | A §1, §4 | S0.1, S2.13, X4 |
| G33 | Voice built out of order (before P1 and cost limits) | A Verdict | S0.1 (D1), Step 1 order |
| G34 | Summaries use qwen-plus; no thinking-off | A 1.3a, C2 | S4.1, S4.2 |
| G35 | No per-question tool filtering | A 1.3a, C3 | S4.3 |
| G36 | No stable prefix / context cache work | A 1.3a, C4 | S4.4 |
| G37 | No 20-question measurement | A C8 | S4.6, P1.14 |
| G38 | C1 only partly (no fixed greeting reply) | A C1 | S4.5 |
| G39 | Full page uses 100vh | A §6.2 | S3.1 |
| G40 | History stacked above chat on phone | A §6.3, 4.1 | S3.2 |
| G41 | Full page forces sessionsOpen(true) on the shared assistant | A §6.4 | S3.3 |
| G42 | "Full page" hidden on phone | A §6.2 (panel) | S3.4 |
| G43 | Tap targets 24–30 px; small Approve/Deny; 10–11 px text | A §6.5, 4.1 | S3.5 |
| G44 | No textarea label; no dialog role, focus trap; Esc focuses input | A §6.6 | S3.4, S3.6 |
| G45 | Emoji mic; no aria-live status | A §6.7 | S3.6 |
| G46 | No camera option | A §6.9 | S3.8 |
| G47 | No offline state | A 4.2 | S3.10 |
| G48 | Long tile grid on phone; contrast unchecked | A §6 recs | S3.5, S3.9 |
| G49 | FAB "?" not "Baiko"; dead FAB on /app/baiko likely covers Send | A §6.1, §6.8 | X1, X3 |
| G50 | No PWA shortcut | A 4.4 | X2 |
| G51 | Jargon placeholder | A §4 | S3.6 |
| G52 | Phases 1, 2, 3 not started | A P1–P3 | P1.x, P2.x, P3.x |
| G53 | Voice preflight (models, Taglish) not done | A 4.3 | P4.1 |
| G54 | Voice tests missing | A 4.3e | P4.2 |
| G55 | No e2e "zero inserts before Approve" | A §2 acceptance | S2.10 |
| G56 | Phone screens never rendered | A §5, §8 | S0.5, S3.11 |
| G57 | `LoadSettings` falls back to defaults (voice on, legacy approve on) on DB error or missing row; no settings seed row per tenant | code check for this plan (`cp/settings.go` L50–105) | S1.1, S1.2 |
| G58 | 2 web unit tests failing since before Baiko | A §5 | O1, O2 |
| G59 | `check-nav-unchanged.mjs` compares with origin/main = HEAD, proves nothing | A §1 | S2.11 |
