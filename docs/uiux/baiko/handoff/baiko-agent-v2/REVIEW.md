# Baiko review: where it stands today (evidence-based)

**Repo:** BluearmERP, `main` @ `880b6731` (read-only clone at `/workspace/bluearmerp-ghl-gap/repo`). Nothing was edited, committed or pushed.
**Date:** 16 Dec 2026 (Asia/Manila).
**Method:** read the Go code, migrations, runbooks and the SolidJS screens. Anything marked *(code search only)* means I searched and found nothing; it does not prove it is absent everywhere.

Grades: **strong** / **partial** / **weak** / **missing**.

## Summary scorecard

| # | Area | Grade | One-line reason |
|---|------|-------|-----------------|
| 1 | Understanding and routing | **weak** | English keyword lists decide everything; chat history is saved but never given to the model; no Taglish; no clarifying questions. |
| 2 | Reasoning and tool use | **weak** | Qwen only writes the final summary. No tool calling, no multi-step, action drafts are built from raw text with no AI. |
| 3 | Action safety | **partial** | Approve-first, server-side navigation and permission check at approve time are good. But Approve trusts the draft the browser sends back: no stored draft, no expiry, no double-tap protection. |
| 4 | Security | **weak** | Entity search has no permission check; tools ignore branch limits; a client-chosen session id can write into another user's chat; file and record text go to the model unfenced; no masking before DashScope. |
| 5 | Self-learning | **weak** | Thumbs only on guide articles; each vote silently changes ranking with no cap or review; evals cover guide search only. |
| 6 | Reliability and operations | **partial** | Good fallback when Qwen fails and a token cap exists. But no retries, no logs or traces, no prompt versions, only a global on/off env switch, in-memory limits. |
| 7 | Enterprise controls | **weak** | No Baiko permission, no per-company settings, no retention, no usage screen, no RA 10173 notice *(code search only)*. |
| 8 | UX (phone/PWA, transparency) | **partial** | PWA, attachments with photo OCR and deep links exist. No voice, draft cards show a summary but no "why" or evidence, PWA opens to Production. |

---

## How Baiko works today (the real flow)

1. `POST /api/v1/copilot/ask` (`api/internal/modules/copilot/ask.go` `postAsk`, lines 228-305) checks the env switch, the per-user rate limit, the off-topic regex filter, and the tenant's daily token cap.
2. `classifyIntent` (ask.go 46-95) lowercases the question and checks a list of English phrases: "create quotation" → **action**, "overdue"/"stock"/"how much" → **ops**, else **docs**.
3. **docs**: keyword search over the embedded help corpus, then Qwen (small model, `qwen-flash`) rewrites the best guides (`helpassistant/compose.go`). If weak, it escalates to ops (ask.go 318-374).
4. **ops**: `toolsForQuery` (ask.go 97-174) picks tools by keyword. Tools run as plain SQL in the copilot package, then `summarizeTools` (ask.go 568-635) packs the JSON and asks `qwen-plus` for a short Markdown answer (max 600 tokens, temperature 0.2).
5. **action**: `askAction` (ask.go 466-534) maps keywords to a draft tool. **No AI is used.** The draft args are the raw question (`"q": query, "note": query`), and a recurring expense draft is always "Suggested recurring expense" for ₱0 (ask.go 472-475).
6. The user taps Approve → `POST /copilot/actions/approve` (`actions.go` 21-56). The server either navigates to a screen with a prefilled form (most types) or inserts a CRM follow-up or recurring expense directly (actions.go 283-378).

---

## 1. Understanding and routing: **weak**

| Finding | Evidence |
|---|---|
| Intent is a fixed list of English phrases. "ilan pa stock ng…", "magkano utang ni…", "sino overdue" all miss unless they contain an English keyword like "stock". | ask.go 46-95, 97-174. No Tagalog/Taglish words in copilot, helpassistant or web help-assistant *(code search only)*. |
| When nothing matches, Baiko runs **financial health** by default, so an unrelated question gets a cash summary. | ask.go 166-171. |
| Chat history is stored, but each question is answered alone. `session_id` is only used to save messages. | ask.go 421, 452, 523; `PackSessionTail` exists but is unused: contextpack.go 190-191 says "for future multi-turn prompts". |
| No clarifying questions. If "stock of item" is ambiguous, it runs a search with whatever text follows "find " or "stock of ". | `extractStockQuery` ask.go 218-226. |
| Off-topic filter is regex-only and can block real ERP questions that mention a word like "recipe" (e.g. recipe/BOM in F&B) unless a rescue word is present. | `helpassistant/topicgate.go`. |
| Good: `@[type:id|label]` mentions resolve exact records, which avoids guessing. | entities.go 142-169. |

## 2. Reasoning and tool use: **weak**

| Finding | Evidence |
|---|---|
| The model never chooses a tool. `llm.ChatRequest` has no `tools`/`tool_choice` fields and the DashScope client has no tool-call parsing. | `api/internal/platform/llm/types.go`; `platform/dashscope/client.go` *(code search only)*. |
| One shot only: tools run, Qwen summarizes, done. It cannot look at one result and then fetch another. | ask.go 433-464. |
| Action drafts are not reasoned. Partner, items, quantities and amounts are not extracted from the question except through @mentions. | ask.go 466-534; tools.go `toolDraftFollowUp`, `toolDraftOpenDocument`. |
| Grounding is by prompt only: "Use ONLY the tool JSON… Do not invent numbers". Nothing checks that numbers in the answer appear in the tool data. | `opsSystemPrompt` ask.go 536-550. |
| Good: Financial Insights and BI pages send the numbers already on screen (`page_facts`), and Baiko is told to retell only those. | ask.go 552-566; `web/src/modules/finance/insights/FinancialInsightsPage.tsx` 427, `reports/ReportsBiDashboard.tsx` 221. |
| Citations: deep-link chips to screens, but answers don't cite record numbers (e.g. "SO-0012") as checkable sources. | tools.go deep links; HelpChatThread.tsx. |
| Smart RFQ is the one real multi-step pipeline (classify, parse, Qwen VL, match), but it lives in the quotation module, not in Baiko. | docs/runbooks/copilot.md item 10; dashscope-rfq-ai.md. |

## 3. Action safety: **partial**

**What's good**
- Writes never auto-post. Most drafts only open a screen with a prefilled form; the user saves there (actions.go 105-117, `openUIFromDraft` 126-147).
- Navigation comes from the server catalog, never from the client's `payload.ui` (actions.go 126-170), and links must be `/app/...` (`safehref.go`).
- Payloads are cut down to allowlisted keys (actions.go 186-248).
- Permission is checked again at approve time for the write types (actions.go 75-124).
- Decisions are logged in `copilot_action_audits` (actions.go 380-391; migration 207).

**Gaps**
| Gap | Evidence | Why it matters |
|---|---|---|
| **Approve trusts the draft sent back by the browser.** There is no server-stored draft. Anyone signed in can call approve with a hand-made payload for `create_follow_up` or `create_recurring_expense`. | `approveBody{Draft actionDraft}` actions.go 16-19, 41-43. `copilot_messages.action_draft` column exists (migration 207) but is never written *(code search only)*. | Baiko's approve endpoint is a second write API that skips the module's own validation. The user approves "what the server proposed" only by convention. |
| Direct inserts skip business rules: recurring expense amount can be ₱0 or negative, `frequency`/`category` are free text, follow-up `partner_id`/`quotation_id`/`sales_id` are not checked to belong to the tenant. | actions.go 283-318, 349-378. | Bad data; possible cross-tenant ID reference if foreign keys don't include tenant. |
| No expiry, no idempotency. A double tap or retry creates two records. | actions.go (no draft id or key). | Duplicate records. |
| Failed approvals are logged as "denied", mixing "user said no" and "system error". Audit insert errors are ignored. | actions.go 45, 387-390. | Audit trail isn't reliable enough for an enterprise review. |
| Audit lacks the reason shown, the model, prompt version, the question, IP/device. | migration 207 `copilot_action_audits`. | Can't explain later "why did Baiko suggest this". |
| `/copilot` is on the list of paths exempt from the commercial (subscription) write gate, so approve-writes still work for a lapsed tenant. | `platform/middleware/commercial.go` 66. | Small, but a policy question. |
| Draft has no "reason" or "evidence" field, only `summary`. | tools.go 32-38. | Your rule is "every AI action is a suggestion with its reason shown". |

## 4. Security: **weak**

| # | Finding | Evidence | Severity |
|---|---|---|---|
| S1 | **Entity search has no permission check.** Any signed-in user can search customers, vendors (including by email), serials, sales invoices, quotations, POs, SOs and load slips through `/copilot/entities/search` or an @mention / "look up" question. The runbook even documents it: "Entity search: authenticated tenant user". | entities.go 35-95, 220-290, 563-581; docs/runbooks/copilot.md "Permissions" table. | High |
| S2 | **Tools ignore branch limits.** Copilot imports neither `datascope` nor `branchiso`. `find_stock` lists every location's balance; financial health is loaded tenant-wide (`dashboard.LoadFinancialHealth(ctx, pool, tu.TenantID)`). The runbook says branch users are filtered "when the underlying APIs enforce it", but Baiko does not call those APIs. | tools.go 138-228; grep of copilot/helpassistant for datascope/branchiso returns nothing. | High |
| S3 | **Session id is trusted from the client.** `persistComposeSession` uses any `session_id` sent, without checking it belongs to the user. It inserts messages into that session and updates its title with `where id = $1` (no tenant filter). Another user in the same company would see the injected messages in their history. | helpassistant/compose.go 355-411 (esp. the `sessionID != nil` branch and the final `update … where id = $1`). Read paths are scoped correctly (sessions.go 57, 92, 102). | Medium-High |
| S4 | **Prompt injection.** File text (up to 8,000 chars per file) and record text in tool JSON (follow-up titles/notes, booking notes, partner names) are pasted into the prompt as plain text with no "this is data, not instructions" fencing. Today the blast radius is small because Qwen can't call tools. **Once tool calling is added, this becomes the top risk.** | ask.go 597-605; compose.go 313-327. | Medium now, High after Phase 1 |
| S5 | `/copilot/tools/run` lets the browser run any tool with any args. Permission checks inside tools still apply, but combined with S1 it is a direct data-pull endpoint. | ask.go 637-655. | Medium |
| S6 | **DashScope data exposure.** The question, tool JSON with customer names and amounts, attachment text, the user's role code and active branch id go to Alibaba Cloud. No masking layer *(code search only)*. Default endpoint is the international one (`dashscope-intl.aliyuncs.com`); the runbook recommends a Singapore workspace URL. | ask.go 604-616; compose.go 295-312; dashscope/client.go 20; docs/runbooks/dashscope-rfq-ai.md "Endpoint region". | Medium (business/privacy) |
| S7 | **OpenAI-compatible endpoint** (`/copilot/openai/v1/chat/completions`) is always mounted. It uses normal sign-in, but it exists to let outside chat front-ends (Open WebUI) reach Baiko, which you have ruled out. It also reports zero tokens and ignores chat history. | openai_compat.go; routes.go 23; docs/plans/unified-2026-10-31-freeze-and-gaps.md row B-OWUI-2. | Medium (policy) |
| S8 | Rate limits and tool cache live in memory per server process, so they reset on restart and don't add up across several API servers. A platform limiter tier also exists. | copilot/ratelimit.go; toolcache.go (45 s TTL); platform/ratelimit/limiter.go 115-117. | Low-Medium |
| S9 | Chat content is kept forever: no retention rule for `copilot_messages` *(code search only)*. Attachments store only name/kind/length (good). | migration 207/208; compose.go 384-399; platform/retention has no copilot entry *(code search only)*. | Medium (RA 10173) |
| S10 | No logs at all in copilot/helpassistant. That's good for PII, but there's no security trail of who asked what beyond saved chats. | grep for log/slog in both packages: none. | Low-Medium |
| Good | Tenant id is always taken from the signed-in user; every SQL has `tenant_id = $1`; secrets come from env; no SQL/shell/HTTP tools; deep links sanitized. | tools.go, entities.go, safehref.go, copilot.md "Chat window hard limits". | |

## 5. Self-learning: **weak**

| Finding | Evidence |
|---|---|
| Thumbs up/down exist only on guide-article cards and require an `article_id`. Live-data answers and action drafts can't be rated. | helpassistant/feedback.go; web HelpResultCard.tsx 12-57. |
| Each vote changes the tenant's search ranking right away (+0.35 up, +0.5 demote), with no cap, no one-vote-per-user rule and no review. One user can push or bury an article. | helpassistant/ranking.go 68-93, applied in 43-66. |
| Admin can read feedback (`/help/feedback`, `/help/feedback/summary`), gated by `user_management.users` read. The runbook says "fix wrong articles, not the model". | helpassistant/routes.go 19-20; copilot.md "Day-to-day" item 2. |
| Evals: ~107 golden questions test **guide retrieval only**. Intent routing has unit tests (`TestClassifyIntent`). No evals for tool choice, numbers, Taglish, drafts or safety refusals. | helpassistant/golden_test.go; web helpGoldenQueries.ts; copilot/ask_test.go. 38 Go tests across both packages. |
| No memory of user or company preferences (default branch, terms like "utang" = receivables). Synonyms and aliases are static files. | helpassistant/synonyms.go; web helpArticleAliases.ts, helpSynonyms.ts. |
| No trace of each run (question, intent, tools, tokens, answer), so there is nothing to learn from besides saved chat text. | migration 207 (no run table); no logging. |

## 6. Reliability and operations: **partial**

| Finding | Evidence |
|---|---|
| Good: if Qwen fails, the user still gets a plain list of tool results; docs fall back to guide titles. | ask.go 617-631, 412-418. |
| 120-second timeout, no retries or backoff, no circuit breaker. A slow DashScope can hold a request for two minutes. | dashscope/client.go 50, 86. |
| Streaming exists for help compose (SSE) but not for Baiko Ask. | compose.go 188-226; web helpApi.ts 182-240. |
| Daily token cap is one env value for every company, by UTC day, partly estimated (chars/4), and **fails open** if the DB read errors. | helpassistant/usage.go; config.go. |
| Kill switch is global env only (`COPILOT_ENABLED`). No per-company or per-feature switch. | helpassistant/config.go. |
| Prompts are Go constants with no version id stored with answers. | ask.go 536; compose.go 52. |
| No metrics, logs or traces for latency, errors, tool failures or cost per user. | code search. |

## 7. Enterprise controls: **weak**

| Finding | Evidence |
|---|---|
| No "can use Baiko" permission. Copilot routes have no `RequirePermission`; every signed-in user can use it. | copilot/routes.go; cmd/server/main.go 215 (mounted on `protected`). |
| No per-company settings (on/off, allowed roles, masking level, retention, token budget) *(code search only)*. | |
| Token usage is stored per company per day (`copilot_usage_daily`) but there's no usage screen or per-user split *(code search only)*. | migration 207. |
| No privacy notice/consent for AI processing, no export/delete of a user's Baiko data beyond deleting a session *(code search only)*. Relevant for RA 10173. | sessions.go 126-145. |
| Language: English only. A `locale` field is passed to compose but not to the ops path. | ask.go 24, 410. |
| Internal team chat already has a Baiko slash command (inside the app, not an outside app). | api/internal/platform/comms/chat/baiko_slash.go. |

## 8. UX (phone/PWA, transparency): **partial**

| Finding | Evidence |
|---|---|
| PWA exists, but it opens to `/app/production`. | web/vite.config.* line 116. |
| Attachments: PDF, Word, Excel/CSV, images with photo OCR (Tesseract), extracted **in the browser**, so the server trusts the text it receives. Attach button is in the side panel. | extractAttachment.ts; HelpAssistantPanel.tsx 460. |
| No voice input *(code search only: no SpeechRecognition/MediaRecorder/getUserMedia in web/src)*. | |
| Draft card says "Action draft — Approve to continue (nothing posted yet)" plus the summary, with Approve/Deny. No reason, evidence or expiry shown. | HelpChatThread.tsx 67-85. |
| A daily ops digest already exists for owners (prefs + sender), which a morning briefing can build on. | migration 246; api/internal/platform/notify/daily_ops.go. |
| Push service worker exists. | web/public/push-sw.js. |

## Top 5 highest-impact gaps

1. **Approve trusts the browser's draft** (no stored draft, expiry, idempotency, reason). Every future agent action depends on fixing this first.
2. **Data access holes**: entity search with no permission (S1), no branch limits in tools (S2), session id injection (S3).
3. **No real intelligence**: English keywords, no tool calling, no multi-step, no conversation memory, drafts built from raw text.
4. **Prompt injection and DashScope exposure**: unfenced file and record text, no masking, no retention, the OpenAI-compatible door left open.
5. **No learning loop or observability**: feedback only on guides, votes change ranking without review, no evals for live answers, no traces, global-only kill switch.

## Not verified
- How Baiko actually renders on a phone (code reading only).
- Whether the production `DASHSCOPE_BASE_URL` is the Singapore workspace, and DashScope's data-retention and training terms.
- Whether the chosen Qwen model on your account supports function calling in compatible mode (Qwen docs say `qwen-plus`/`qwen-max` do; check on your account).
- Whether foreign keys on `crm_follow_up_tasks` would block a cross-tenant `partner_id`.
- Whether the platform rate limiter is shared across servers.
- Whether migration 208 is applied in production.
