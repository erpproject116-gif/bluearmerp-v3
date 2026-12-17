# Design — baiko-staging-fixes

## 1. One budget gate for every model call
- New package `api/internal/platform/aibudget` (no imports from `copilot` or `helpassistant`, so there is no import cycle).
  - `Check(ctx, pool, tenantID, userID, limits) error` checks company tokens/day, user tokens/day and ₱/month, in Manila days and months. Any DB error → `ErrBudgetCheck` (fail closed).
  - `RecordTokens(ctx, pool, tenantID, userID, model, usage)` writes `copilot_usage_daily` (company) and `copilot_usage_user_daily` (user), with `est_cost_php` priced by model.
  - `MonthSpendPHP(ctx, pool, tenantID, monthStart)` = `sum(copilot_usage_daily.est_cost_php)` + `sum(copilot_voice_usage.est_cost_php)` for the Manila month.
  - The voice gate checks voice seconds (company/user) plus `MonthSpendPHP` before calling Alibaba, then inserts `copilot_voice_usage(seconds, model, est_cost_php)`.
- Callers: copilot ask (all modes), agent loop, `helpassistant` compose (stream and non-stream), `cms/generate.go`, openai-compat (if it can reach a model), voice.
- Limits come from `copilot_settings` via `LoadSettings`; the env `COPILOT_DAILY_TOKEN_CAP` stays as an extra ceiling (the lower one wins).

## 2. Pricing
`pricing.go` table (USD per 1M tokens, Singapore list prices checked 16 Dec 2026): qwen-flash 0.05/0.40; qwen-plus 0.40/1.20 (thinking off) and 0.40/4.00 (thinking on, if ever used); ASR `qwen3-asr-flash` 0.000035 USD per second. An unknown model is priced at the most expensive known entry. Rate: `BAIKO_USD_PHP_RATE`, default 64.05. These are estimates, not the bill. Reconcile once against the Alibaba console after the staging run.

## 3. Admin limit validation
Reject (422, plain message) 0, negative, non-numeric, above the maximum, or user above company. Plan-default maximums (John to confirm): tokens/day company 2,000,000, user 500,000; voice s/day company 7,200, user 1,800; ₱/month 5,000. Minimums: tokens 1; voice company 60, user 30; ₱ 1. Stored values of 0 or less (old rows) are read as the default. Turning something off uses `enabled` / `voice_enabled`, never a 0 limit.
Why reject instead of "0 = off": a 0 limit has meant "unlimited" before, so reusing 0 with a new meaning invites mistakes. There are already switches for turning things off.

## 4. Permissions
Every Baiko route calls `freshHasCopilotUse` (role permission + user override from the DB). It never short-circuits on the cached `TenantUser` permission map. That's one small indexed query per request. Owners and platform superadmins still pass. A DB error → deny.

## 5. Branch scope for tools
Each tool in the registry gets `Scope: "screen" | "company_only" | "none"` with a reason. "company_only" tools refuse for users whose role applies user scopes (`datascope.RoleAppliesUserScopes`). "screen" tools reuse `ApplyUserScopesSQL` with the same filters as the matching screen.

## 6. Run records
`recordRun(mode, status, model, usage, latency, steps)` is called once per answer from: docs, ops (agent and keyword), action, greeting (model "", 0 tokens, status `fixed`), insights retell, and helpassistant compose (via a small `runs` writer in `aibudget` or a shared `copilotruns` package to avoid cycles). `run_id` and `usage` (in/out tokens, latency_ms) are added to the JSON answer and the SSE `run_finished` event. No new chat UI.

## 7. Privacy gate (fail safe)
- The notice text lives in one place on the server (`privacyNoticeText`) and in one client constant (fallback copy, kept the same; a unit test checks they match).
- States: loading → (ok & acked) chat | (ok & not acked) notice + "Got it" | (load error) fallback notice + "Continue" → chat. If the ack save fails, the chat still opens, a local flag remembers "ack pending", and the save is retried silently on the next open.
- The server never requires the ack. The D11 text is marked DRAFT until John approves.

## 8. Delete my chats
Delete for (tenant, user): `copilot_sessions` (messages cascade), `copilot_memory_items`, `copilot_feedback`, `copilot_privacy_acks`, `copilot_runs` (steps cascade; drafts' `run_id` set null). Keep `copilot_action_audits` (approval records) and `copilot_voice_usage` (seconds and cost only, no content; needed for limits and billing). The notice says so. Export includes run metadata.

## 9. Voice length
Server-only measurement: WAV header; Ogg (last page granule / 48 kHz for Opus); MP4/M4A (`mvhd` duration/timescale); WebM (Duration element, else the last Cluster timecode + last SimpleBlock relative timecode, times TimecodeScale). Refuse if unreadable or > 31 s. The client's `duration_ms` is ignored (it may stay in the form for logging only, never for limits).

## 10. 80% alerts
After every recorded token use and every voice clip, call `maybeEmitBudgetAlerts`. On crossing, keep the `copilot_budget_alerts` row (once per kind/period) **and** insert one `crm_notifications` row per owner/admin (`dedupe_key = "baiko:" + kind + ":" + period + ":" + user`, `source = "baiko"`, severity `warning`). Confirm owners/admins can see the bell without nav changes; if not, stop and report.

## 11. Read-only export script (`api/cmd/baiko-eval-export`)
- Input: DB URL from the env var the repo already uses for migrate (never printed), `--tenant-id`, `--from` / `--to` (Manila local time, e.g. `2026-12-20T09:00`), optional `--user-id`, `--clips path` (optional text file with the 10 "what was said" lines; defaults to the PREFLIGHT clip list), `--write-preflight`.
- Safety: `BEGIN READ ONLY`; refuse unless `tenants.is_demo = true` or `--i-confirm-test-company`; output contains only that tenant's rows.
- P4.1 rows: `copilot_voice_usage` ordered by `created_at` → Seconds, Model, Cost ₱. "What Baiko heard" = the first `copilot_messages` row with `role = 'user'` in a session of that user, created within 120 s after the clip, as long as the QA protocol was followed (send the transcript unedited as its own message). Otherwise blank. Human columns blank: Match?, Wrong words, Notes. "What was said" from `--clips` in order.
- D10 rows: `copilot_runs` in the window ordered by time → Run ID, Mode, Tokens in/out, Seconds (latency_ms/1000, 1 decimal), Cost ₱; Tools used = `string_agg(copilot_run_steps.tool_name order by seq)`; Question = the latest user message in the same session at or before the run; Baiko's answer (short) = the next assistant message, first 140 characters, one line. Human columns blank: Correct answer, Facts OK?, Notes.
- Output: markdown to stdout, or replace the marked blocks in PREFLIGHT (`<!-- BAIKO-EVAL:P41:BEGIN -->` … `END`, `<!-- BAIKO-EVAL:D10:BEGIN -->` … `END`). Totals line: clips, total seconds, total ₱; questions, average tokens, average ₱ per question.
- Privacy: staging test company with fake data only. No new storage of voice text: the transcript is only what the user chose to send as a chat message, which already follows chat retention and delete-my-chats.

## 12. check:nav
Add `web/vite.config.ts` and `web/index.html` to PROTECTED. Keep `--base` (default: merge-base with origin/main). Reports use `--base 880b6731`.
