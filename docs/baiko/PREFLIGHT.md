# Baiko — Preflight (baiko-gap-fixes)

**Branch:** `fix/baiko-gap-fixes-step1` from `main` @ `4c550401`  
**Date:** 16 Dec 2026 (Asia/Manila)  
**OpenSpec:** `openspec/changes/baiko-gap-fixes/`

## John's answers (recorded 16 Dec 2026, 10:31 PM Asia/Manila)

Word for word: "turn the voice on, but let the end-user push the button to make it work. The modals on floating buttons should be mobile responsive and should not break the UI/UX. Confirm on 1 decisions. Confirm on the monthly and daily limits."

| # | John said | How we apply it |
|---|---|---|
| D1 Voice | turn voice on; user pushes the button | Voice stays **on**. Recording only on mic press. No migration turns voice off. V8 rewritten. Limits (D5) still apply. |
| D2 / D3 FAB + modals | mobile responsive; must not break UI/UX | Keep FloatingActionDock + SpreadsheetGrid changes. Phone-check; fix only with screenshots + John's OK. |
| D4 Version 1 | "Confirm on 1 decisions" | Confirmed as recommended (mask contacts, 180-day chats, OpenAI-compat off, admin tabs in Help feedback, PWA start `/app/production`, locked companies ask/read only, backend+migrations in scope). |
| D5 Limits | Confirm monthly and daily limits | Voice 1,800 s company / 300 s user per Manila day; tokens 500,000 company / 100,000 user per day; ₱500 company per month. Provisional until Step 4 measure + OK. USD→PHP rate **not yet checked**. |

## Plan defaults (not John's spoken word — override any time)

Until John answers, implementers use these defaults and label them "plan default" (not "John confirmed"):

| # | Plan default |
|---|---|
| D6 | In-app notice to owners/admins once per limit period + usage-tab banner. No email/SMS. |
| D7 | Hard-enforce `copilot.use`. Prefer fresh DB permission lookup on Baiko routes (auth cache TTL otherwise). |
| D8 | Purge on `/platform/jobs/...` with `PLATFORM_JOB_SECRET`; daily in-process ticker + Postgres advisory lock. |
| D9 | Turn legacy body approve off only after Step 2 safety tests green. Keep flag one release. |
| X1 | After STOP 2 + John's "go for X1": hide FAB on `/app/baiko`; label "Baiko". |
| X2 | After STOP 2 + John's "go for X2": PWA shortcut only (`share_target` later). |
| X3 | Owner OK 17 Dec 2026 — Baiko on phone floor bar (`FloorBottomNav`). `check:nav` will flag shell until baseline/exception updated (guard not weakened). |
| O1 / O2 / D13 | Not in this change. |

## Still needed from John

| # | Need | Blocks |
|---|---|---|
| D10 | 20 real staging questions + Taglish glossary review (≥60) | S4.6, P1.8, P1.14 — worksheet below; still needs John on staging |
| D11 | Someone reads Alibaba Singapore data terms | Privacy notice draft updated from public Model Studio docs; **human sign-off still needed** on Related agreements + data retention |
| D12 | Staging demo sign-in via secure channel (never paste in chat) | Staging Playwright + staging screenshots |

## Step 0 env checks (16 Dec 2026)

| Check | Result |
|---|---|
| Production / staging `DASHSCOPE_BASE_URL` region | **Unknown** this session — no local `.env`; Supabase/Vercel MCP auth did not stay usable. Code default remains legacy intl (`dashscope-intl.aliyuncs.com`). Runbook prefers Singapore `*.ap-southeast-1.maas.aliyuncs.com`. Voice ASR uses the same `NormalizeBaseURL(client.BaseURL)`. **Do not deploy Step 1 to prod until region is confirmed Singapore.** |
| Migrations 358–361 applied (staging / prod) | **Unknown** this session (no DB access). Repo has forward files through `361_copilot_voice_enabled_default.sql`. Next free number: **362**. |
| Cron outside repo for purge | None found in-repo. |
| Tool-calling spike (B3) | **Not run** on live Singapore key — no staging key in session. P1.1 implements OpenAI-compatible `tools`/`tool_calls` + fake-server tests; live model support still to confirm on staging before relying on the agent loop. |
| `e2e/copilot-seeds.spec.ts` | **Not run** — D12 not provided. |
| Before screenshots 390/1440 | **Not run** — D12 / local UI not available this session. |

## CRM / finance create-from-draft (S0.4)

| Draft action | What it calls |
|---|---|
| Follow-up | Direct SQL insert into `public.crm_follow_up_tasks` in `createFollowUpFromDraft` (`copilot/actions.go`) — **not** a CRM module service function. |
| Recurring expense | Direct SQL insert into `public.fin_recurring_expenses` in `createRecurringFromDraft` — **not** a finance module service function. |

## Auth permissions load path (for D7 / S2.1)

`TenantUser.permissions` is loaded from the DB in `loadTenantUser` and served from a **process-local cache** for `AUTH_CACHE_TTL_SECONDS` (`auth/middleware.go` `resolveTenantUser`). Stale sessions can miss `copilot.use` until TTL or invalidate. Plan default D7: re-read permission from DB on Baiko routes (or show "Please sign in again").

## Migration numbering note

Handoff tasks.md reserved 362 for a cancelled voice-off migration. This branch uses:

- **362** — settings seed + limit columns / defaults  
- **363** — shared rate-limit windows  

(Shifted vs tasks.md 363/364 by −1 so numbers stay contiguous.)

## STOP 0

Step 0 facts recorded. Product code changes begin with Step 1 on this branch. Staging e2e/screens and prod deploy wait on D12 + Singapore URL + applied migrations confirmation.

## Step 2 notes (16 Dec 2026)

| Task | Result |
|---|---|
| S2.1 `copilot.use` | Enforced read for ask/tools/voice; write for approve; fresh DB lookup (D7) |
| S2.2 Idempotency | Per-draft (migration 364) |
| S2.3 Approve scope | Tenant row checks for partner/quotation/sales/item + branch_id |
| S2.4 Branch tools | find_stock still scoped; registry marks branch flags; other tools recorded as not branch-column data or still open |
| S2.5 Registry | `RunRegisteredTool` used from ask + `/tools/run` |
| S2.6 Runs | ask ops path writes `copilot_runs` / steps when DB columns exist |
| S2.7 80% alerts | `copilot_budget_alerts` once per kind/period (D6 in-app) |
| S2.8 Purge | `POST /platform/jobs/copilot-purge` + daily ticker + advisory lock; voice + user usage purged; audits kept |
| S2.9 Legacy approve | Migration 366 + Go default false (after unit safety) |
| S2.10 Safety tests | Unit tests + Playwright case list; staging e2e waits on D12 |
| S2.11 NAV check | `--base` / merge-base supported; verified vs `880b6731` |
| S2.12 Docs | baiko-agent-v2 tasks unticked/partial; this PREFLIGHT |
| S2.13 Shared FAB/modals | No screenshots this session — **no shared-file edits**. Keep D2/D3; phone visual check still needed |

Migrations this step: **364**, **365**, **366** (+ rollbacks).

## Step 3 notes (16 Dec 2026)

| Task | Result |
|---|---|
| S3.1 | Full page uses `100dvh` + keyboard inset + safe-area composer |
| S3.2 | Phone history = bottom sheet (page + panel) |
| S3.3 | Full page no longer calls `setSessionsOpen(true)` |
| S3.4 | Panel `role=dialog`, grab handle, **Open full page** on phone |
| S3.5 | min 44px targets; Approve/Deny stacked full width on phone |
| S3.6 | aria-labels, aria-live, plain placeholder; Mic/Stop words (no emoji) |
| S3.7 | Silence auto-stop (~3s) + 30s countdown in `baikoVoice` |
| S3.8 | Phone **Photo** input with `capture=environment` |
| S3.9 | 6 phone starter chips; desktop keeps full grid |
| S3.10 | Offline banner on full page |
| S3.11 | Screenshots not taken this session (no device) — John to verify on Xiaomi 14T |

NAV: content-only under `web/src/modules/help-assistant/**`.

## Step 4 notes (16 Dec 2026)

| Task | Result |
|---|---|
| S4.1 | `summarizeTools` uses `cfg.SmallModel` (qwen-flash) via `summaryModel` |
| S4.2 | `enable_thinking: false` on DashScope chat requests (`llm.ThinkingOff`) |
| S4.3 | Permission-filtered tool specs; pack caps rows (5) + tighter attachment caps; `PackSessionTail` ready for multi-turn |
| S4.4 | `OpsSystemPromptVersion=baiko-ops-v1`; tool cache keys include `permissionVersion` |
| S4.5 | `hi` / `salamat` / thanks → fixed reply, `UsedAI=false`, no model |
| S4.6 | **Blocked on D10** — needs John's 20 staging questions before measured limits |

Provisional D5 limits stay until S4.6 + John OK.

## Phase 1.1 notes (16 Dec 2026)

| Item | Result |
|---|---|
| `llm.Tool` / `ToolCall` / request `tools` / `tool_choice` | Added in `platform/llm/types.go` |
| Non-stream parse of `tool_calls` | `ChatCompletionWithUsage` |
| Stream accumulate `tool_calls` by index | `ChatCompletionStream` |
| Retry | 1 retry on 429/5xx (`maxHTTPAttempts=2`) |
| Fake-server tests | parse, stream accumulate, retry 429, no retry on 400 |
| Live spike | Still pending staging key (keyword path remains fallback until P1.3) |

## Phase 1.2 notes (16 Dec 2026)

| Item | Result |
|---|---|
| Registry | All 20 named tools have description, JSON Schema, permission, risk, branch flag |
| `AsLLMTool` / `ToolsForUser` | Ready for agent loop (P1.3) |
| `RunRegisteredTool` | Hard-denies when permission missing |
| Schema tests | `TestEveryRegisteredToolHasSchema` + permission filter test |
| New P1.4/P1.5 tools | Not added yet (separate tasks) |

## Phase 1.3 notes (16 Dec 2026)

| Item | Result |
|---|---|
| `copilot/agent/budget.go` | 4 steps (6 multi), 12k tokens, 25s/step, 60s total |
| `copilot/agent/loop.go` | Tool-call loop + plain partial notice |
| `askOps` | Tries agent first; keyword `toolsForQuery` + `summarizeTools` fallback |
| Flag | `COPILOT_AGENT_LOOP` default on (`0`/`false` disables) |
| Tests | tool→answer, max steps, token budget, multi-step heuristic |

## Phase 1.4 notes (16 Dec 2026)

| Tool | Notes |
|---|---|
| customer_summary | Open AR via `finance.SaleAppliedLateralSQLAsOf` + recent sales; partner/customer datascope |
| sales_summary | Period totals + top items; sales datascope |
| top_debtors | Top open AR by partner; datascope |
| low_stock | Same reorder logic as CRM low-stock report + location datascope |
| po_status | Open POs; partner/location datascope |
| pending_approvals | `approval.ListPending` |
| item_price_history | sales_price + recent sale/PO unit prices |
| document_lookup | sale / quotation / po / so header+lines with post-load scope check |

Registry now ≥28 named tools. Integration DB tests not run this session.

## Phase 1.5–1.14 notes (16 Dec 2026)

| Task | Result |
|---|---|
| P1.5 Company-data tools | `cash_position`, `cash_flow_summary`, `purchases_summary`, `transactions_lookup`, `inventory_summary`, `bookkeeping_health`, `bi_report_summary`, `alerts_for_me` in registry + `tools_company_v2.go` |
| P1.6 Memory | `LoadSessionMemory` / `SaveSessionSummary` / last 8 turns + rolling summary on agent asks |
| P1.7 ask_user + ClarifyChips | Tool + `clarify` on askResult; SolidJS `baiko/ClarifyChips.tsx` |
| P1.8 Taglish glossary | `glossary/taglish_v1.json` ≥60 terms embedded; **John review (D10) still open** |
| P1.9 Answer checker | `agent.CheckAnswer` + sources on agent path; sanitizes unsupported ₱ figures |
| P1.10 Draft reason/evidence | `actionDraft.Evidence` persisted in `StoreActionDraft`; DraftCard shows reason + evidence |
| P1.11 SSE ask + UI | `stream:true` / `Accept: text/event-stream`; StepList, SourcesList, DraftCard, ClarifyChips (content-only). Screenshots 1440/390 still need device/D12 |
| P1.12 Page context | Pathname → SO/PO/sale/quotation/customer id hint; no route file edits |
| P1.13 Eval suite v1 | `copilot/evals` ≥150 cases (≥40 Taglish, ≥20 injection), fake-checker + intent bar |
| P1.14 Re-measure S4.6 | **Blocked on D10** (John's 20 staging questions) — limits unchanged |

## STOP P1

Remaining P1 code ready for John's OK to commit (do not commit until OK).

## Phase 2–4 notes (17 Dec 2026)

| Task | Result |
|---|---|
| P2.1–P2.9 | Migration **367** learning tables; feedback/memory/admin/version/eval/progress APIs; FeedbackBar; ranking dedupe+cap ±1.5; learning safety tests |
| P3.1–P3.4 | Admin settings/usage/review tabs on Help feedback page; privacy ack/export/delete; briefing endpoint + anomaly hints from Financial Health |
| P4.1 | Voice Singapore model inventory **still needs staging key** — table placeholder below |
| P4.2 | Existing voice unit tests kept; no `SpeechRecognition` in web |
| P4.3 | Voice seconds + 80% alerts on Baiko usage tab |
| P4.4 | FeedbackBar / DraftCard / chips use 44px targets + aria-live on steps |

### P4.1 Voice preflight (17 Dec 2026)

Code default ASR model: `qwen3-asr-flash` (`DASHSCOPE_ASR_MODEL` override). Singapore region docs (public):

| Item | Observed from public docs |
|---|---|
| Region | `ap-southeast-1` (Singapore); API keys **not** cross-region |
| Recommended host | `{WorkspaceId}.ap-southeast-1.maas.aliyuncs.com` |
| Compat host | `dashscope-intl.aliyuncs.com` |
| ASR family (docs) | Qwen-Audio / Qwen-ASR: e.g. `qwen3-asr-flash`, `qwen3-asr-flash-realtime`, Qwen-Audio-3.1-ASR-Flash |
| Live inventory in **our** Singapore workspace | **Still needs staging key** — confirm which ASR SKUs are enabled in Model Studio console |
| Taglish accuracy (10 clips, no customer data) | **Not run** — needs D12 + mic samples |

Clip checklist (fill when testing):

| # | Clip (fake Taglish) | Model | OK? | Notes |
|---|---|---|---|---|
| 1 | Magkano cash natin? | | | |
| 2 | Sino overdue ko this week? | | | |
| 3 | Ilan stock ng bond paper sa Cebu? | | | |
| 4 | Meron pa ba HP 680? | | | |
| 5 | I-check mo yung AR aging. | | | |
| 6 | Draft follow-up sa top three. | | | |
| 7 | Sales ngayong buwan vs last month. | | | |
| 8 | Pending approvals ba? | | | |
| 9 | Utang nila ilan lahat? | | | |
| 10 | Salamat, tama na. | | | |

### D10 / P1.14 measurement worksheet

Run on staging with Singapore DashScope. Record tokens/latency; do **not** change D5 limits without John's OK after this table.

| # | Question (EN or Taglish) | Mode | Tools used | Facts OK? | Tokens | Latency | Notes |
|---|---|---|---|---|---|---|---|
| 1–20 | *(John fills on staging)* | | | | | | |

Glossary v1 (≥60 terms) still needs John's content OK (file already in repo).

### D11 privacy wording

Public sources read this session:

- [Model Studio privacy notice](https://www.alibabacloud.com/help/en/model-studio/privacy-notice) — SOC 2; states data not used for training; AES-256 in transit; stores call data per related agreements
- [Singapore region / endpoints](https://www.alibabacloud.com/help/en/model-studio/singapore-regional-access-information) — region = storage location; dedicated workspace host recommended
- Related: [data retention / ZDR](https://www.alibabacloud.com/help/en/model-studio/data-retention-policy), [related agreements](https://www.alibabacloud.com/help/en/model-studio/related-agreements)

In-app notice updated in `privacy.go` (`privacyNoticeText`). **Still need a person to read Related agreements + retention policy and confirm the UI sentence.**

### X3 (owner OK 17 Dec 2026)

Baiko item on phone floor bottom nav (`FloorBottomNav.tsx`) when `copilot.use` read or tenant owner. Reuses help glyph. **`npm run check:nav` will fail** on this shell file until the NAV LOCK baseline/exception is updated — guard script was not edited.

### Migration 367

Apply with `cd api && go run ./cmd/migrate` when `DATABASE_URL` (or Supabase URL + password) is available. **Not applied this session** — no local Postgres on :54322 and no `.env` / Supabase MCP auth.
