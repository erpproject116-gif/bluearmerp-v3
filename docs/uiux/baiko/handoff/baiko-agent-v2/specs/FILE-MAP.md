# Proposed file and folder map

Legend: **NEW** = new file · **MOD** = modify existing · **KEEP** = untouched. Paths are real on `main` @ 880b6731 unless NEW.
NAV LOCK: no changes under `web/src/shell/**`, `web/src/App.tsx`, `web/src/routes/**`, `web/src/index.css`, `theme.css`, `branding-shell.css`, `App.css`.

## Backend (Go)
```text
api/internal/platform/llm/types.go                         MOD  tools, tool_choice, tool_calls, ToolCall types
api/internal/platform/dashscope/client.go                  MOD  tool calls in request/response + stream; retries; per-call timeout
api/internal/platform/dashscope/client_test.go             MOD  tool-call parse tests
api/internal/modules/copilot/routes.go                     MOD  new routes (feedback, memory, admin, me/export, voice/transcribe)
api/internal/modules/copilot/voice.go                      NEW  voice messages: limits, Alibaba ASR call, delete audio, record seconds/cost (VOICE-PLAN)
api/internal/platform/dashscope/asr.go                     NEW  Alibaba speech-to-text client (Singapore)
api/internal/modules/copilot/ask.go                        MOD  delegate to agent loop; keep keyword path as fallback
api/internal/modules/copilot/actions.go                    MOD  approve/deny by draft_id; legacy flag; outcomes in audit
api/internal/modules/copilot/entities.go                   MOD  per-type permission map
api/internal/modules/copilot/tools.go                      MOD  datascope for branch tools; structured draft args
api/internal/modules/copilot/action_catalog.go             MOD  register new draft types
api/internal/modules/copilot/openai_compat.go              MOD  gated by setting (404 when off)
api/internal/modules/copilot/ratelimit.go                  MOD  use platform limiter / shared counters
api/internal/modules/copilot/toolcache.go                  MOD  key includes permission version
api/internal/modules/copilot/agent/loop.go                 NEW
api/internal/modules/copilot/agent/registry.go             NEW
api/internal/modules/copilot/agent/prompt.go               NEW  versioned prompts, fencing helpers
api/internal/modules/copilot/agent/checker.go              NEW
api/internal/modules/copilot/agent/mask.go                 NEW
api/internal/modules/copilot/agent/budget.go               NEW
api/internal/modules/copilot/agent/sse.go                  NEW  event writer
api/internal/modules/copilot/agent/*_test.go               NEW
api/internal/modules/copilot/tools_read_v2.go              NEW  customer_summary, sales_summary, top_debtors, low_stock, po_status, pending_approvals, item_price_history, document_lookup
api/internal/modules/copilot/drafts.go                     NEW
api/internal/modules/copilot/runs.go                       NEW
api/internal/modules/copilot/memory.go                     NEW
api/internal/modules/copilot/settings.go                   NEW
api/internal/modules/copilot/feedback.go                   NEW
api/internal/modules/copilot/admin.go                      NEW
api/internal/modules/copilot/privacy.go                    NEW  export/delete
api/internal/modules/copilot/evals/cases/*.jsonl           NEW
api/internal/modules/copilot/evals/runner_test.go          NEW
api/internal/modules/copilot/evals/fakedashscope/server.go NEW  httptest fake
api/internal/modules/helpassistant/compose.go              MOD  session ownership check; fenced attachments
api/internal/modules/helpassistant/ranking.go              MOD  dedupe + cap
api/internal/modules/helpassistant/feedback.go             MOD  dedupe table
api/internal/modules/helpassistant/usage.go                MOD  fail closed; per-tenant budget from settings
api/internal/modules/crm/follow_up_tasks.go                MOD? expose a create function for reuse (only if none exists)
api/internal/modules/finance/recurring_expenses.go         MOD? expose a create function for reuse (only if none exists)
api/internal/platform/retention/evaluator.go               MOD  copilot retention
api/internal/platform/notify/daily_ops.go                  MOD  (Phase 3) briefing section + deep link to Baiko
api/migrations/NNN_copilot_agent_core.sql (+rollback)      NEW
api/migrations/NNN_copilot_learning.sql (+rollback)        NEW
api/migrations/NNN_copilot_use_permission.sql (+rollback)  NEW
api/cmd/server/main.go                                     KEEP (copilot.RegisterRoutes already mounted)
```

## Frontend (SolidJS)
```text
web/src/modules/help-assistant/CopilotWorkspacePage.tsx    MOD  content-only: history sheet on phone, quick chips, settings sheet
web/src/modules/help-assistant/HelpChatThread.tsx          MOD  render steps, sources, typed cards, clarify chips, feedback
web/src/modules/help-assistant/HelpAssistantPanel.tsx      MOD  same thread components; keep attach
web/src/modules/help-assistant/helpApi.ts                  MOD  SSE ask client, approve by id, feedback, memory, admin
web/src/modules/help-assistant/baiko/StepList.tsx          NEW
web/src/modules/help-assistant/baiko/SourcesList.tsx       NEW
web/src/modules/help-assistant/baiko/DraftCard.tsx         NEW  typed cards (follow-up, PR, quotation, email, recurring)
web/src/modules/help-assistant/baiko/ClarifyChips.tsx      NEW
web/src/modules/help-assistant/baiko/FeedbackBar.tsx       NEW
web/src/modules/help-assistant/baiko/Composer.tsx          NEW  attach, camera (capture), hold-to-talk voice messages (VOICE-PLAN), send/stop
web/src/modules/help-assistant/baiko/HistorySheet.tsx      NEW
web/src/modules/help-assistant/baiko/BaikoSettingsSheet.tsx NEW memory items, privacy notice
web/src/modules/help-assistant/baiko/useBaikoStream.ts     NEW
web/src/modules/help-assistant/baiko/baiko.css             NEW  scoped under .baiko-root (no global styles)
web/src/modules/help-assistant/helpAssistantContext.tsx    MOD  optional page_context provider (record_type/id/filters)
web/src/shared/copilotApproveHandoff.ts                    MOD  approve by draft_id; keep seed keys
web/src/modules/user-management/help-feedback/*            MOD  admin tabs inside existing page content: Baiko settings, Usage, Review queue
web/e2e/copilot-seeds.spec.ts                              KEEP (must stay green)
web/e2e/baiko-agent.spec.ts                                NEW
web/vite.config.*                                          KEEP unless John approves start_url/shortcut change
```

## Docs
```text
docs/runbooks/copilot.md                MOD  new flow, settings, evals, release steps
docs/runbooks/baiko-privacy.md          NEW  DashScope region/retention, masking, RA 10173 notes
openspec/changes/baiko-agent-v2/**      NEW  (copy from this package at P0)
```
