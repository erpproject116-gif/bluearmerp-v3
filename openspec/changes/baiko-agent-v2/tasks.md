# Tasks — baiko-agent-v2

<!-- nav-keep-as-is -->
Every task: no sidebar/header/shell/App.tsx/routes/global style changes; additive only; no commit/push/merge without John's explicit OK; finish each phase at its STOP.

## P0 Preflight (read-only)
- [ ] 0.1 Re-check latest `origin/main` vs 880b6731 for every path in `FILE-MAP.md`; record in `docs/baiko/PREFLIGHT.md`
- [ ] 0.2 Confirm next free migration numbers; confirm permission catalog location and seeding pattern
- [ ] 0.3 Confirm whether crm and finance modules expose create functions for follow-ups and recurring expenses
- [ ] 0.4 Confirm DashScope model supports tool calling on John's account (small spike with staging key, no customer data)
- [ ] 0.5 Run baseline: `go test ./internal/modules/copilot/... ./internal/modules/helpassistant/...`, `npx playwright test e2e/copilot-seeds.spec.ts`; save results
- [ ] **STOP 0** — John reviews preflight

## P0 Safety foundations
- [x] 0.6 Migration core + rollback (settings, runs, run_steps, action_drafts, audit columns, session summary) — `358_copilot_agent_core.sql`
- [ ] 0.7 Stored drafts: ask returns draft_id when store succeeds; approve/deny by id; idempotency; expiry; legacy body flag default on — partial: per-draft idempotency + legacy off in baiko-gap-fixes Step 2
- [ ] 0.8 Approve re-check: permission, owner, tenant/branch of referenced ids; writes via module create functions — partial: tenant id re-check + commercial lock in baiko-gap-fixes
- [x] 0.7a Commercial lock: Ask OK; Approve blocked when `day1commercial.WriteBlocked` (missing from original tasks; DECISIONS-V1 #7)
- [x] 0.9 Entity search per-type permissions
- [ ] 0.10 datascope in find_stock — partial: find_stock scoped; other tools registry + remaining branch scope still open
- [x] 0.11 Session ownership in `persistComposeSession`; scoped title update
- [ ] 0.12 Untrusted-data fencing helper — partial: wired into compose/ops in baiko-gap-fixes Step 1; capture e2e still open
- [x] 0.13 Masking v1 helpers + settings default `contacts`
- [ ] 0.14 `copilot.use` permission + seed (`359`) — partial: enforced with fresh DB lookup in baiko-gap-fixes Step 2
- [x] 0.15 Settings service (cache 60 s); OpenAI-compatible endpoint gated, default off
- [ ] 0.16 Audit outcome/reason/draft_id/IP/UA columns + insert path — partial: ask→runs writer added in baiko-gap-fixes Step 2
- [ ] 0.17 Shared rate limit; daily cap fails closed; per-company daily and monthly budget in pesos; per-user daily limit (COST-PLAN C5) — see baiko-gap-fixes Step 1
- [ ] 0.17a Record model, tokens and estimated cost per run and step; admin usage shows ₱ estimate; alert at 80% (COST-PLAN C7) — partial in baiko-gap-fixes Step 2
- [ ] 0.18 Retention job for copilot data — partial: moved to `/platform/jobs/copilot-purge` + daily ticker in baiko-gap-fixes Step 2
- [ ] 0.19 Unit tests: masking, fencing, entity owner, ask export — partial: DB integration / Playwright safety still open
- [ ] **STOP P0** — John reviews diff summary, test output, demo video/screens (IN PROGRESS — core safety landed; remaining items above)

## P1 Intelligence
- [ ] 1.1 llm types + DashScope client tool calls (non-stream + stream) + retries
- [ ] 1.2 Registry wrapping existing 20 tools with schemas, permission, risk, branch flag
- [ ] 1.3 Agent loop with budgets (4 steps default, 6 only for multi-step; ~12k tokens, 25 s/step, 60 s total) + keyword fallback
- [ ] 1.3a Cost rules C1-C4: keyword path answers simple questions without Qwen; qwen-flash first, qwen-plus only for multi-step or drafts; thinking off; send only relevant permitted tools; stable prompt prefix for context caching; short-lived caches keyed by company, user, permissions
- [ ] 1.4 New read tools (customer_summary, sales_summary, top_debtors, low_stock, po_status, pending_approvals, item_price_history, document_lookup) via module code
- [ ] 1.4a Company-data read tools (cash_flow_summary, cash_position, purchases_summary, transactions_lookup, inventory_summary, bookkeeping_health, bi_report_summary, alerts_for_me) via the same report/module code and permissions as the screens (LEARNING-PLAN.md)
- [ ] 1.5 Memory: last 8 turns + rolling summary
- [ ] 1.6 `ask_user` clarify; UI chips
- [ ] 1.7 Taglish glossary v1 (≥60 terms, reviewed by John)
- [ ] 1.8 Answer checker + sources
- [ ] 1.9 Structured draft args + reason + evidence
- [ ] 1.10 SSE ask + StepList, SourcesList, DraftCard, ClarifyChips in SolidJS (content-only)
- [ ] 1.11 Page context provider (opt-in pages: SO, PO, invoice, customer detail)
- [ ] 1.12 Eval suite v1 (≥150 cases incl. ≥40 Taglish, ≥20 injection) green in CI
- [ ] 1.13 Measure tokens, steps and model per question on John's 20 staging questions; propose default limits from the numbers (COST-PLAN C8)
- [ ] **STOP P1** — John tries 20 real questions in staging

## P2 Self-learning
- [ ] 2.1 Feedback API + FeedbackBar on every answer/draft
- [ ] 2.2 Review queue tab (inside Help feedback admin content)
- [ ] 2.3 Versioned prompts/glossary; runs record versions; rollback
- [ ] 2.4 Memory items with confirm, view, delete; secret filter
- [ ] 2.5 Ranking vote dedupe + cap
- [ ] 2.6 Live eval: small sample nightly, full set weekly, each with a token budget; trend table (COST-PLAN C6)
- [ ] 2.7 Suggested patterns: Baiko offers "Remember this?" for repeated user habits; nothing saved without confirm; scoped by company and user
- [ ] 2.8 Company-specific glossary and eval cases from that company's misses, never shared across companies
- [ ] 2.9 Monthly progress report per company: eval scores, thumbs-down rate, clarifying rate, draft approval rate vs earlier months (report only)
- [ ] **STOP P2** — John reviews first weekly review session

## P3 Enterprise and proactive
- [ ] 3.1 Admin settings tab + usage tab (by user/day/tool, ₱ estimate) + audit CSV
- [ ] 3.2 Privacy notice (first use) + export/delete my data
- [ ] 3.3 Morning briefing in daily ops + push deep link to Baiko; built from database queries, model summary optional and short (COST-PLAN C6)
- [ ] 3.4 Read-only anomaly hints with reasons
- [ ] **STOP P3**

## P4 Phone UX
- [ ] 4.1 History bottom sheet, sticky composer, camera/file on full page, big Approve/Deny, quick chips
- [ ] 4.2 Offline and error states; a11y pass (labels, focus, 44 px targets, contrast)
- [ ] 4.3 Voice messages per `VOICE-PLAN.md` (only when John says to start): preflight checks which Alibaba speech models the Singapore workspace offers and Tagalog/Taglish accuracy with sample recordings, no customer data
- [ ] 4.3a Hold-to-talk button in Composer (Baiko content only); MediaRecorder; max ~30 s; auto-stop on silence; mic permission only on tap
- [ ] 4.3b Server endpoint: receive clip, check `voice_enabled` and voice-second limits (fail closed), call Alibaba ASR in Singapore, return text; delete audio after transcription
- [ ] 4.3c Show transcript in composer for editing; send only on Send
- [ ] 4.3d Record voice seconds and cost; usage tab shows them; 80% alert; admin toggle `voice_enabled` default false
- [ ] 4.3e Tests: limit cut, silent clip, audio deleted, voice off hides button and refuses endpoint, limit reached keeps typing, no direct browser call to Alibaba or Google
- [ ] 4.4 PWA start_url/shortcut (only after John's OK)
- [ ] **STOP P4**

## Acceptance (all phases)
- [ ] Existing tests + `copilot-seeds.spec.ts` green; nav files unchanged (`git diff --stat origin/main -- web/src/shell web/src/App.tsx web/src/routes` empty)
- [ ] No write without Approve (e2e asserts zero inserts before approve)
- [ ] No cross-tenant or cross-branch data in any tool (tests)
- [ ] Captured DashScope bodies masked per setting
