# Architecture: Baiko agent v2

Checked against `main` @ `880b6731`. Plain words first, then the components.

## Today vs target
| Step | Today (code) | Target |
|---|---|---|
| Decide what the user wants | `classifyIntent` English keywords (`copilot/ask.go` 46-95) | Qwen with tool list + glossary; keyword router kept as fast path/fallback |
| Pick tools | `toolsForQuery` keywords (ask.go 97-174) | Qwen tool calls, validated against registry + permissions |
| Steps | 1 | up to 6, with budgets |
| Memory | none sent to model | last 8 turns + rolling summary + confirmed memory items |
| Answer | Qwen summary, prompt-only grounding | summary + answer checker + sources |
| Writes | browser-held draft, approve trusts payload | stored draft, approve by id, re-check, idempotent module create |
| Transport | JSON (Ask), SSE only for help compose | SSE for Ask with step events; JSON kept for old clients |
| Data to DashScope | raw names/amounts/files | masked per company setting, fenced untrusted blocks |
| Observability | none | `copilot_runs` + steps, metrics, admin views |

## Components (Go, package `api/internal/modules/copilot`)
- `agent/loop.go`: the run loop. Input: `RunInput{User, Query, SessionID, PageContext, Attachments, Entities, Locale}`. Emits events to a sink (SSE writer or collector for JSON mode).
- `agent/registry.go`: `ToolSpec{Name, Description, InputSchema, Permission, Access, Kind(read|draft|ui), Risk(low|medium|high), BranchScoped bool, Run func}`. Only specs the user is allowed to use are sent to Qwen each turn.
- `agent/prompt.go`: versioned system prompts (`baiko.system.v3`…), glossary injection, untrusted-data fencing helpers.
- `agent/checker.go`: number/fact check against tool outputs; builds `sources[]`.
- `agent/mask.go`: masking/unmasking with a per-run token map (never persisted to DashScope logs).
- `agent/budget.go`: step, token and time budgets; daily cap (fail closed).
- `drafts.go`: create/load/expire stored drafts; `approve.go` re-check + idempotent execution through module services.
- `runs.go`: run + step trace writer; usage aggregation.
- `memory.go`: session summary and memory items.
- `settings.go`: per-tenant Baiko settings with cache (60 s).
- `feedback.go`: answer/draft feedback (help article feedback stays in helpassistant).
- `evals/`: JSONL cases + Go test runner with fake DashScope.
- `platform/dashscope/client.go` + `platform/llm/types.go`: add tools/tool_calls, retries with backoff (2 tries on 429/5xx), 25 s per call default.

## Request flow (Ask, streaming)
1. `POST /api/v1/copilot/ask` with `Accept: text/event-stream` (or `stream: true`).
2. Gatekeeper: settings.enabled, `copilot.use` read, rate limit (platform limiter), budget.
3. Resolve entities locally (mentions + server search with permissions).
4. Build context: system prompt vN, glossary, memory, page context (ids re-read server-side), fenced attachments.
5. Mask → Qwen. Loop: tool calls → registry check → run as user → mask → back to Qwen.
6. Final text → unmask → checker → sources → events `answer`, `draft` cards, `done`.
7. Persist messages, run, steps, usage.

## Fallbacks
- Qwen error/timeout: keyword router + tool tables (today's behaviour), event `notice{kind:"ai_unavailable"}`.
- Budget hit mid-run: stop, show partial results with a plain notice.
- Tool error: returned to Qwen as an error result; user sees the step marked failed.

## What is NOT added
No Python/Node service, no vector DB service, no outside router, no SQL/shell/HTTP tools, no auto-post.
