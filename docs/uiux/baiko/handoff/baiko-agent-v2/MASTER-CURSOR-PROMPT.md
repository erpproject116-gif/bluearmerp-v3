# MASTER CURSOR PROMPT — Baiko agent v2

Paste everything below into Cursor (Agent mode) at the root of the BluearmERP repo. The handoff package should first be copied into the repo at `docs/uiux/baiko/handoff/baiko-agent-v2/` (that copy is task P0.0 and needs John's OK like any other change).

---

You are implementing **Baiko agent v2** for BluearmERP: turning the built-in assistant Baiko into a secure, intelligent, self-learning ERP agent, in phases, with a stop for John's review after each phase.

## 0. Hard rules (never break these)
1. **Read-only until approved.** Start in read-only mode. Do not edit any file until John says "go" for the current phase.
2. **No commit, push, merge, rebase or force-push without John's explicit OK** for that exact action. Work on a branch `feat/baiko-agent-v2-pN`. Forward commits only; never rewrite history.
3. **NAV LOCK.** Never modify the sidebar, header, shell, `web/src/App.tsx`, `web/src/routes/**`, `web/src/shell/**` or global styles (`index.css`, `theme.css`, `branding-shell.css`, `App.css`, `theme-dark-compat.css`). UI work stays inside the Baiko page content, the existing Baiko side panel and the existing Help feedback admin page content. No new routes unless John explicitly approves one.
4. **Additive, no lost features.** Keep Smart RFQ, map import, serial/lot propose, doc seeds and their sessionStorage keys, @mentions, history, attachments, Financial Insights / BI `page_facts` retell, help compose streaming, internal team-chat Baiko slash command.
5. **Approve-first AI.** Every write is a stored draft with a plain reason and evidence; nothing is saved until the user taps Approve; approval re-checks permission and data. No auto-post of journals, stock, payments or emails. No delete/void/post tools.
6. **In-app only.** No Messenger, Viber, Telegram, Open WebUI or other outside chat apps. The OpenAI-compatible endpoint becomes off by default.
7. **Qwen via DashScope only** (Alibaba Cloud, Singapore workspace URL). No OpenRouter or other outside router or provider.
8. **Permissions and tenant isolation.** Every tool runs as the signed-in user with tenant id from auth, module permissions, and branch scope (`api/internal/platform/auth/datascope`). Never take tenant/user/branch from the request body or the model.
9. **No raw SQL, shell or HTTP tools for the model. No second Python (or Node) service.** Orchestration stays in Go in `api/internal/modules/copilot`.
10. **Privacy.** Mask per company setting before DashScope; fence untrusted text (files, notes, emails, names) as data; never log prompts with personal data; retention applies.
11. **Migrations:** next free numbers at the time (latest on 880b6731 is 355), `set local lock_timeout`, matching rollback in `api/migrations/rollback/`.
12. **Plain words** in all user-facing copy and in your phase reports to John (he is not deeply technical and mixes Tagalog and English).
14. **Cost limits (agreed by John).** Follow `COST-PLAN.md` C1-C8. Limits stop model calls and fail closed; thinking mode off by default; self-learning never changes budgets.
13. If anything in the package conflicts with the code, **stop and ask**; never invent features. Mark anything you couldn't verify.

## 1. Read these files first, in this order
1. `README.md` (package index)
2. `REVIEW.md` (evidence of today's gaps, with file and line citations)
3. `PLAN.md` (phases, decisions, threats, red-team, references)
4. `openspec/changes/baiko-agent-v2/proposal.md`, `design.md`, `tasks.md`, `specs/*/spec.md`
5. `specs/ARCHITECTURE.md`
6. `specs/SECURITY-THREAT-MODEL.md`
7. `specs/DATA-MODEL.md`
8. `specs/API-CONTRACTS.md`
9. `specs/TOOL-CATALOG.md`
10. `specs/SELF-LEARNING-AND-EVALS.md`
11. `specs/FILE-MAP.md` (NEW / MOD / KEEP per path)
11a. `COST-PLAN.md` (agreed cost rules C1-C8: cheap model first, skip the model when not needed, hard limits that fail closed, small background costs, spend tracking)
11b. `VOICE-PLAN.md` (agreed voice rules V1-V8: voice messages only via Alibaba speech-to-text in Singapore, through the BluearmERP server)
11c. `DECISIONS-V1.md` (version 1 decisions: recommendations, not yet confirmed by John; region answered: Singapore)
11d. `LEARNING-PLAN.md` (continuous learning; read tools for cash flow, bookkeeping, BI reports)
11e. `alerts/ALERTS-SIGNALS-REVIEW.md` and `alerts/ALERTS-POLISH-PLAN.md` (context for the Phase 3 briefing and anomaly hints; the polish plan is a proposal, not approved for building)
12. `UI-SPEC.md` and `mockups/png/*.png` (open `mockups/*.html` for detail)

Then read the real code listed in `FILE-MAP.md` (at least: `api/internal/modules/copilot/*.go`, `api/internal/modules/helpassistant/*.go`, `api/internal/platform/dashscope/client.go`, `api/internal/platform/llm/types.go`, `api/internal/platform/auth/datascope/filter.go`, `api/migrations/207_copilot_foundation.sql`, `208_copilot_chat_ux.sql`, `docs/runbooks/copilot.md`, `web/src/modules/help-assistant/*`, `web/src/shared/copilotApproveHandoff.ts`).

## 2. Phases and stop points
Follow `tasks.md` exactly. At each **STOP**, post a phase report to John and wait:
- what changed (files, NEW/MOD), in plain words
- test and check output (commands below)
- screenshots at 1440 px and 390 px for UI changes, next to the matching mockup
- risks, anything unverified, decisions needed
- the exact commit message you propose (do not commit until he says OK)

| Phase | Scope | Stop |
|---|---|---|
| P0 Preflight | read-only checks 0.1-0.5 | STOP 0 |
| P0 Safety | stored drafts, approve by id, entity permissions, branch scope, session ownership, fencing, masking, settings, `copilot.use`, traces, shared limits, retention | STOP P0 |
| P1 Intelligence | tool calling, agent loop, registry, new read tools, memory, clarify, glossary, checker + sources, structured drafts, SSE + UI, page context, evals v1 | STOP P1 |
| P2 Self-learning | feedback, review queue, versions, memory items, ranking cap, nightly evals | STOP P2 |
| P3 Enterprise/proactive | admin settings/usage/audit, privacy notice + export/delete, morning briefing, anomaly hints | STOP P3 |
| P4 Phone UX | history sheet, composer with camera, big cards, states, a11y; voice messages per VOICE-PLAN.md only when John says to start them; PWA start_url only after John decides | STOP P4 |

Decisions with recommendations in `DECISIONS-V1.md` (masking: contacts; retention: 180 days; OpenAI-compatible endpoint off; admin tabs in Help feedback page; keep PWA start `/app/production`; locked commercial access can ask but not approve; backend + migrations in scope). These are **recommendations, not yet confirmed by John**: use them as proposed defaults, list them in the preflight report, and get John's confirmation before the phase that depends on them. Voice is decided (`VOICE-PLAN.md`). Region is answered: Singapore.

## 3. Verification commands (run and paste results at each stop)
```bash
# Backend
cd api && go build ./... && go vet ./internal/modules/copilot/... ./internal/modules/helpassistant/... ./internal/platform/dashscope/...
cd api && go test ./internal/modules/copilot/... ./internal/modules/helpassistant/... ./internal/platform/dashscope/... ./internal/platform/auth/datascope/...
cd api && go test ./internal/modules/helpassistant/ -run Golden
cd api && go test ./internal/modules/copilot/evals/... -run Eval      # from P1
# Frontend
cd web && npx tsc --noEmit -p . && npm run test:unit -- src/modules/help-assistant src/shared   # web/package.json has test, test:unit, test:e2e (no typecheck/lint script on 880b6731)
cd web && npx playwright test e2e/copilot-seeds.spec.ts e2e/baiko-agent.spec.ts   # or npm run test:e2e -- <spec>
# NAV LOCK and scope
git diff --stat origin/main -- web/src/shell web/src/App.tsx web/src/routes web/src/index.css web/src/theme.css web/src/branding-shell.css web/src/App.css web/src/theme-dark-compat.css   # must be empty
git diff --name-only origin/main   # every file must appear in specs/FILE-MAP.md
# Migrations
ls api/migrations | sort -n | tail -5 && ls api/migrations/rollback | tail -5
```
(Check that the npm script names exist in `web/package.json`; use the real names if they differ and say so.)

## 4. Acceptance you must prove before each STOP
- No write without Approve (e2e: zero inserts before approve; one insert after; replay = one).
- Branch-limited user sees only their branches; user without module permission gets nothing from entity search.
- Forged approve payload rejected; foreign `session_id` ignored.
- DashScope request bodies captured by the fake server are masked per setting and contain fenced data blocks.
- Existing tests and `copilot-seeds.spec.ts` green; NAV LOCK diff empty.
- From P1: eval release bar met (tool ≥90%, facts 100%, safety 100%).

## 5. Style
Go: match existing package style (`response.OK/Err`, `auth.FromContext`, `pgxpool`), table-driven tests. SolidJS: match `HelpChatThread.tsx` patterns and Tailwind token classes; scoped CSS under `.baiko-root` only. Copy in plain words.
