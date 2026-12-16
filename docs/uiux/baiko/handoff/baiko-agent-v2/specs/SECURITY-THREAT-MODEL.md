# Security and privacy threat model

Assets: company records (customers, prices, balances), user permissions, the Qwen API key, chat history, audit trail.
Actors: normal user, curious user without some permissions, branch-limited user, malicious insider, outside attacker with a stolen session, poisoned content (supplier PDF, customer note, email text), the model itself (mistakes).

| ID | Threat | Today (evidence) | Mitigation | Test |
|---|---|---|---|---|
| T1 | Forged approve payload creates records the server never proposed | approve trusts body draft (`actions.go` 16-43) | stored drafts, approve by id + idempotency key, re-check | forged body → 400; replay → one record |
| T2 | Branch-limited user sees other branches | tools tenant-only (`tools.go` 138-228) | datascope in every branch-scoped tool | two-branch fixture |
| T3 | Record search without module permission | `entities.go` 220-290 no checks | per-type permission map | user without sales read → empty + denied flag |
| T4 | Writing into another user's session | `compose.go` 355-411 trusts `session_id` | ownership check; tenant+user in updates | cross-user session id → new session |
| T5 | Prompt injection via files/notes/names/emails | raw text in prompt (ask.go 597-605) | fenced data blocks, "data is not instructions" rule, per-turn tool allowlist, write tools only draft, checker, approve screen shows real data | injection eval cases (≥20) |
| T6 | Injection makes model call a tool the user didn't ask for | n/a today (no tool calling) | registry permission + risk; high-risk tools require explicit user intent phrase; max 3 drafts per turn | eval |
| T7 | Data exposure to Alibaba Cloud | names/amounts/files/role/branch sent (ask.go 604-616; compose.go 295-312) | masking, minimum fields per tool, Singapore workspace URL, retention, contract/DPA check | captured request bodies in tests |
| T8 | Hallucinated numbers presented as facts | prompt-only | answer checker + sources | numeric eval 100% |
| T9 | Cost abuse / runaway loops | in-memory per-process limits; cap fails open (`usage.go`) | step/token/time budgets; platform limiter; fail closed | budget test |
| T10 | Outside app access via OpenAI-compatible API | always mounted (`openai_compat.go`) | setting, default off; 404 when off | route test |
| T11 | Poisoned learning (vote spam, malicious memory) | unlimited ranking boosts (`ranking.go` 68-93) | one vote per user, capped boost, reviewed releases, memory only on user confirm, secret filter on memory | spam test |
| T12 | Secrets in chat | prompt rule only | secret pattern filter on input and memory (API keys, card numbers) → refuse + not stored | unit test |
| T13 | Over-retention of personal data (RA 10173) | no retention | per-company retention job; user export/delete | job test |
| T14 | Audit gaps | failures logged as "denied", errors ignored | outcome enum, reason, model, prompt version, IP/UA; log on audit failure | audit test |
| T15 | Lapsed tenant writes via Baiko | `/copilot` exempt in `commercial.go` 66 | decision (John); if blocked, approve returns read-only notice | middleware test |
| T16 | Stale permission in tool cache | 45 s per-user cache (`toolcache.go`) | include permission version in key | unit test |
| T17 | XSS via model Markdown | Markdown renderer + link allowlist exists (`HelpMarkdown.tsx`, `safeAppPath.ts`) | keep; model never returns HTML; cards are typed | existing tests |
| T18 | Client-supplied OCR/file text used to build drafts | browser extraction (`extractAttachment.ts`) | server validates every item/price against DB; file text only suggests | draft test |

## Rules that never change by learning
Permissions, tenant/branch scope, masking level, approval requirement, tool allowlist, budgets. Only admins change settings, and every change is audited.

## DashScope checklist (human)
- Base URL is the Singapore workspace (`https://{workspace-id}.ap-southeast-1.maas.aliyuncs.com/compatible-mode/v1`, per `docs/runbooks/dashscope-rfq-ai.md`).
- Read Alibaba Model Studio data-retention and "not used for training" terms; record the answer in the runbook.
- Separate API keys for production and staging; rotate yearly.
