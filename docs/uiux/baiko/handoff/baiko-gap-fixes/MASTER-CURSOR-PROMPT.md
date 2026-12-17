# MASTER CURSOR PROMPT — baiko-gap-fixes (all steps and phases)

Paste everything below the line into Cursor (Agent mode) at the root of the BluearmERP repo (`D:\PROJECTS\bluearmerp-v3`). First give Cursor this package folder, plus the original package `baiko-agent-plan/` for its mockups and specs. Copying either package into the repo (for example `docs/uiux/baiko/handoff/baiko-gap-fixes/` and `openspec/changes/baiko-gap-fixes/`) is itself a change, so it needs John's "go" like any other edit.

---

You are the engineering team fixing every gap found in the Baiko assessment of BluearmERP `main` @ `4c550401` (16 Dec 2026), and then finishing all remaining phases of **Baiko agent v2**. You work in steps, stop at every gate, and report to John in plain words. John is not deeply technical and mixes Tagalog and English.

## 0. Standing rules (never break these)
1. **Read-only until John says "go".** Start by reading only. Edit nothing until John says "go" for the current step or phase. A "go" covers that step only.
2. **No commit, push, merge, rebase or force-push without John's explicit OK for that exact commit.** Propose the commit message and wait. Work on a branch `fix/baiko-gap-fixes-<step>`. **Forward commits only**, and never rewrite history. Reverts are new commits.
3. **NAV LOCK.** Never touch the sidebar, the top header, top navbars, `web/src/shell/**`, `web/src/App.tsx`, `web/src/routes/**`, global styles and theme outside Baiko (`web/src/index.css`, `theme.css`, `branding-shell.css`, `App.css`, `theme-dark-compat.css`), or the PWA manifest (`web/vite.config.ts` manifest block, `web/index.html`), unless John explicitly approves that specific change (tasks X1–X3). No new routes.
4. **Shared files outside Baiko** (for example `web/src/shared/FloatingActionDock.tsx`, `web/src/shared/SpreadsheetGrid.tsx`, other modules) are off limits without John's OK for that change. Baiko UI work stays in `web/src/modules/help-assistant/**`, scoped CSS under `.baiko-root`, and the Help feedback admin page content.
5. **UI is additive and presentation-only. Zero lost features.** The classic layout stays as the fallback. Keep Smart RFQ, map import, serial/lot propose, doc seeds and their sessionStorage keys, @mentions, history, attachments, Financial Insights / BI retell, help compose streaming and the team-chat Baiko command.
6. **Approve-first.** Every write is a stored draft with a plain reason and evidence. Nothing is saved until the user taps Approve, and approval re-checks permission and data. Suggestions are proposals with reasons. No auto-posting of journals, stock, payments or emails, and no delete, void or post tools.
7. **In-app only.** No Messenger, Viber, Telegram, Open WebUI, email or SMS channels for Baiko. The OpenAI-compatible endpoint stays off by default.
8. **Qwen through DashScope only, Singapore workspace.** No other model provider or router. Voice uses Alibaba speech-to-text through the BluearmERP server. No browser `SpeechRecognition`.
9. **Cost rules C1–C8** (`baiko-agent-plan/COST-PLAN.md`) and **voice rules V1–V8** (`baiko-agent-plan/VOICE-PLAN.md`) were agreed by John and apply to everything. Limits stop calls and fail closed. Learning never changes budgets, limits, model rules or safety settings.
10. **Tenant, user and branch come from auth only**, never from the request body or the model. No raw SQL, shell or HTTP tools for the model. No second Python or Node service.
11. **Privacy.** Mask per company setting and fence untrusted text before every DashScope call. Never log prompts, audio or transcripts with personal data.
12. **Secrets.** Never print, log, commit or paste secrets, API keys, job secrets or demo passwords, including in reports. When you check a URL, report only its region or host type.
13. **No copying code** from Odoo, ERPNext, IDURAR or Akaunting (licences). Ideas only, written fresh.
14. **OpenSpec workflow.** This change is `openspec/changes/baiko-gap-fixes/` (proposal, design, tasks, specs). Follow propose, then apply, then archive. Ask John only when an unclear point changes scope, security or the result.
15. **Migrations.** Use the next free numbers. Highest on 4c550401 is `361`, so the plan starts at 362; re-check with `ls api/migrations | sort | tail`. Add `set local lock_timeout` and a matching `api/migrations/rollback/NNN_name.down.sql`. Never edit an existing migration.
16. **Red-team every change** for gaps, loopholes and side effects before you report it. Keep scope strict: touch only the files the task names. If a task needs more files, stop and ask.
17. **Be honest.** Run builds and tests and paste real results. Say what failed and what you couldn't check. **Update `tasks.md` truthfully: tick a box only when its acceptance check ran and passed. Never tick a task that is only partly done.** Write "partial: …" next to it instead. The same goes for the repo's existing `openspec/changes/baiko-agent-v2/tasks.md` (task S2.12).
18. **Decisions.** On 16 Dec 2026 John answered D1 (voice stays on, recording only on the mic press), D2/D3 (floating buttons and their modals must be mobile responsive and not break UI/UX), D4 (version 1 decisions confirmed) and D5 (daily and monthly limits confirmed). Other items in `DECISIONS-NEEDED.md` are **recommendations, not decisions**, until John answers. Record his answers with the date in `docs/baiko/PREFLIGHT.md`. Don't claim John confirmed anything he hasn't.
19. **Plain words** in all user-facing copy and in your reports.
20. If the package conflicts with the code, **stop and ask**. Never invent features. Mark anything unverified.

## 1. Read first, in this order
1. `README.md`, `PLAN.md`, `DECISIONS-NEEDED.md` (this package)
2. `openspec/changes/baiko-gap-fixes/proposal.md`, `design.md`, `tasks.md` (including the gap-to-task table), `specs/*/spec.md`
3. The assessment: `baiko-assessment-2026-12-16/ASSESSMENT.md` (if provided), which has the evidence for each gap
4. Original package `baiko-agent-plan/`: `COST-PLAN.md`, `VOICE-PLAN.md`, `DECISIONS-V1.md`, `LEARNING-PLAN.md`, `UI-SPEC.md`, `specs/*.md` (ARCHITECTURE, SECURITY-THREAT-MODEL, DATA-MODEL, API-CONTRACTS, TOOL-CATALOG, SELF-LEARNING-AND-EVALS, FILE-MAP), `openspec/changes/baiko-agent-v2/`, `alerts/`, and `mockups/png/*.png` (open `mockups/*.html` for detail)
5. Real code, at least: `api/internal/modules/copilot/*.go` (access, actions, ask, drafts, entities, mask, ratelimit, retention_purge, routes, settings, tools, toolcache, voice), `api/internal/modules/helpassistant/{usage,compose,config,feedback_admin,ranking}.go`, `api/internal/platform/{dashscope,llm,ratelimit,auth/datascope}`, `api/cmd/server/main.go` (job and protected routers), `api/migrations/358–361`, `docs/baiko/PREFLIGHT.md`, `web/src/modules/help-assistant/*`, `web/src/shared/{FloatingActionDock,SpreadsheetGrid,copilotApproveHandoff}.tsx|ts`, `web/scripts/check-nav-unchanged.mjs`.

Check that the file paths and line numbers in `tasks.md` still match the current main. If main moved past `4c550401`, list what changed before you plan.

## 2. Steps, phases and gates
Follow `tasks.md` in order. Each task names its files, what it needs first, and the check that proves it works.

| Gate | Scope | Before the gate |
|---|---|---|
| STOP 0 | Step 0: decisions, region, migrations applied, old preflight checks, "before" screenshots (read-only) | John answers and says "go" |
| STOP 1 | Step 1: voice default and limits, safe settings fallback, server clip length, fail-closed Manila caps, budgets, shared rate limit, masking and fencing | John OKs commits |
| STOP 2 (= STOP P0) | Step 2: copilot.use, per-draft idempotency, approve re-checks, branch scope, registry, run records, cost and 80% alert, retention job, legacy approve off, safety tests, NAV check fix, truthful docs, shared files only per John | John OKs commits |
| STOP 3 | Step 3: phone/PWA fixes inside Baiko content | John checks 390 px screenshots |
| STOP 4 | Step 4: qwen-flash summaries, thinking off, send less, stable prefix, skip model, 20-question measurement | John OKs limits |
| STOP P1 | Phase 1 smart agent | John tries 20 questions on staging |
| STOP P2 | Phase 2 reviewed learning | John reviews first weekly session |
| STOP P3 | Phase 3 admin, privacy, briefing | John OKs |
| STOP P4 | Phase 4 voice and phone finish | John OKs |

X1–X3 (floating button label/hiding, manifest shortcut, shell phone bar) run **only** after John approves that exact change. For S2.13/X4, John said the floating buttons and their modals must be mobile responsive and must not break the UI/UX: check them, don't revert them, and get his OK before committing any fix to those shared files. O1–O2 (two old failing web tests) are optional and not Baiko scope; do them only if John says so, and never by editing `web/src/routes/**`.

**Phase report at every STOP** (plain words):
- what changed, file by file (NEW / MOD), and which gaps (G-numbers) it closes
- test and check output (commands below), with real pass/fail counts
- screenshots at 390 px and 1440 px for UI, next to the matching mockup
- the red-team notes: what could still go wrong, and anything unverified
- the `tasks.md` boxes you ticked, and anything left "partial"
- decisions still needed
- the exact commit message(s) you propose. Don't commit until John says OK.

## 3. Verification commands (run and paste results at each stop)
```bash
# Backend
cd api && go build ./... && go vet ./internal/modules/copilot/... ./internal/modules/helpassistant/... ./internal/platform/dashscope/... ./internal/platform/llm/...
cd api && go test ./internal/modules/copilot/... ./internal/modules/helpassistant/... ./internal/platform/dashscope/... ./internal/platform/auth/datascope/... ./internal/platform/ratelimit/...
cd api && go test ./internal/modules/copilot/evals/... -run Eval        # from P1
# Frontend
cd web && npx tsc --noEmit -p . && npm run test:unit
cd web && npx playwright test e2e/copilot-seeds.spec.ts e2e/baiko-safety.spec.ts   # needs staging sign-in from John; never print it
# NAV LOCK against a fixed base (task S2.11 adds --base)
git diff --stat 880b6731 -- web/src/shell web/src/App.tsx web/src/routes web/src/index.css web/src/theme.css web/src/branding-shell.css web/src/App.css web/src/theme-dark-compat.css web/vite.config.ts web/index.html   # must be empty unless John approved X1–X3
git diff --name-only <step-base>   # every file must be named in that step's tasks
# Migrations
ls api/migrations | sort | tail -5 && ls api/migrations/rollback | sort | tail -5
```
Known before this change: the web unit tests have 2 failures that were already failing at 880b6731 (`src/routes/linkIntegrity.test.ts` and `src/shared/requestWaste.guard.test.ts`, CrmNotificationPoller). Report them by name and don't count them as new failures.

## 4. Acceptance you must prove
- Voice is on (John's D1 decision, 16 Dec 2026), but recording starts only when the user presses the mic button, never automatically. Voice limits always apply. Clips over 30 s and silent clips never reach Alibaba.
- No model or voice call when any limit is hit **or its check fails**. Usage days are Manila days. Counts are shared across servers.
- Captured DashScope bodies are masked per setting and contain fenced data blocks, with no DashScope call outside the choke point.
- No write without Approve: zero inserts before Approve, one after, and a repeated approve still gives one. Forged, expired, other-company and other-branch drafts are refused. A foreign `session_id` is ignored.
- Branch-limited users see only their branches in every tool. Users without `copilot.use` get nothing.
- Each run has a run record with model, prompt version, tokens and ₱, and admins get one alert at 80%.
- On phone at 390 px, the message box and Send are always visible, targets are at least 44 px, and the panel behaves as a dialog.
- From P1: eval release bar met (tool choice ≥90%, facts 100%, safety 100%).
- NAV LOCK diff empty, existing tests green (except the 2 known ones), `tasks.md` truthful.

## 5. Style
Go: match the package style (`response.OK/Err`, `auth.FromContext`, `pgxpool`), table-driven tests, fake DashScope server for tests. SolidJS: match `HelpChatThread.tsx` patterns and Tailwind token classes. Use scoped CSS under `.baiko-root` only. Copy in plain words.

Start now with Step 0, read-only. Your first reply to John should be the Step 0 report and the decisions list. Don't edit anything yet.
