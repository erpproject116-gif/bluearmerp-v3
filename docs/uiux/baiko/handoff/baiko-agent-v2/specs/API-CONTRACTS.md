# API contracts

Base: `/api/v1/copilot` (protected group, `cmd/server/main.go` 215). All responses use the existing `response.OK/Err` envelope except SSE.

## POST /ask (extended, backwards compatible)
Request (new fields optional):
```json
{ "query": "sino overdue ko this week?", "pathname": "/app/dashboard", "session_id": 123,
  "locale": "tl", "attachments": [{"name":"po.pdf","kind":"pdf","text":"..."}],
  "entities": [{"type":"customer","id":42,"label":"Juan Cruz Trading"}],
  "page_facts": {}, "page_context": {"record_type":"sales_order","record_id":981,"filters":{"status":"open"}},
  "stream": true, "client_request_id": "c7f1..." }
```
JSON response (stream=false): today's `askResult` plus `run_id`, `sources[]`, `drafts[]` (each with `draft_id`, `reason`, `evidence`, `expires_at`), `clarify` (optional). `action_draft` kept for one release (mirrors `drafts[0]`).

SSE (`Accept: text/event-stream` or stream=true). Event names follow AG-UI-style shapes:
| event | data |
|---|---|
| run_started | `{run_id, session_id}` |
| step_started | `{seq, kind:"tool", tool, label:"Checking overdue invoices"}` |
| step_done | `{seq, ok, denied, rows, label:"Found 12 invoices"}` |
| text_delta | `{delta}` |
| clarify | `{question, choices:[{id,label}], allow_free_text}` |
| draft | `{draft_id, type, summary, reason, evidence[], payload_preview, expires_at, required_permission}` |
| sources | `[{label, href, record_type, record_id}]` |
| notice | `{kind:"ai_unavailable"|"budget"|"masked", message}` |
| run_finished | `{status, usage:{prompt_tokens, completion_tokens}, model, prompt_version}` |
| error | `{code, message}` |

Errors: ERR_COPILOT_DISABLED (503), ERR_COPILOT_FORBIDDEN (403, no copilot.use), ERR_COPILOT_RATE / ERR_COPILOT_CAP (429).

## POST /actions/approve (new shape)
`{ "draft_id": "uuid", "idempotency_key": "uuid" }` → `{decision:"approved", result:{next, hint, seed?, id?}}`.
Errors: 404 not found/not yours, 409 already decided (returns first result), 410 expired, 403 permission, 422 validation from module service.
Old body `{draft:{...}}` accepted only while `COPILOT_LEGACY_APPROVE=true` (default false after one release).

## POST /actions/deny
`{ "draft_id": "uuid", "reason": "wrong customer" }`.

## POST /feedback
`{ "run_id": 555, "draft_id": null, "vote": "down", "reason_code": "wrong_numbers", "correction": "..." }` (one per user per run; later vote updates).

## Memory
GET /memory · POST /memory `{text, scope:"user"|"company"}` (company needs admin) · DELETE /memory/{id}.

## Admin (permission: user_management.users)
GET /admin/settings · PATCH /admin/settings · GET /admin/usage?from&to&group=user|day|tool · GET /admin/runs?status&user · GET /admin/feedback?status · PATCH /admin/feedback/{id} · GET /admin/audit/export.csv

## POST /voice/transcribe (voice messages, VOICE-PLAN; only when company `voice_enabled`)
- Request: `multipart/form-data` with one audio clip (max about 30 s, size limit enforced server-side).
- Checks: `copilot.use`, company `voice_enabled`, per-user and per-company daily voice-second limits (fail closed).
- Response: `{text, audio_seconds, voice_seconds_left_today}`. Nothing is sent to `/ask` until the user taps Send.
- Errors: `ERR_VOICE_OFF`, `ERR_VOICE_LIMIT`, `ERR_VOICE_EMPTY` (silent clip), `ERR_VOICE_FAILED`. Typing keeps working in every case.
- The clip is deleted after transcription; only seconds, model and cost are recorded.

## Privacy
GET /me/export (zip of the user's sessions, runs, feedback, memory) · DELETE /me/data (sessions, memory, feedback; audits kept).

## Unchanged
/config, /entities/search (now permission-filtered), /tools/run (now registry + permission; consider admin-only), /sessions/*, /openai/v1/* (404 unless setting on).
