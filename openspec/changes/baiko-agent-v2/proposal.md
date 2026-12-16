# Baiko agent v2 (secure, intelligent, self-learning; in-app only)

**Change id:** `baiko-agent-v2` · **Owner request (16 Dec 2026):** "We need to polish Baiko to become a production grade and enterprise grade secure, intelligent and self-learning AI agent" · **Checked against code:** 880b6731 (re-check in P0)

<!-- nav-keep-as-is -->
> **Do not modify sidebar/header/nav components, App.tsx, routes or global styles.** UI changes stay inside the Baiko page content, the existing Baiko side panel, and the existing Help feedback admin page content.

## Why
Baiko today routes by English keywords, never lets Qwen choose tools, forgets the conversation, and approves drafts the browser sends back. Entity search skips permissions and tools skip branch limits. See `REVIEW.md` in the handoff package.

## What changes
- Phase 0 safety: stored drafts + approve by id, permission/branch fixes, session ownership, untrusted-data fencing, masking, per-company settings, `copilot.use` permission, run traces, retention, OpenAI-compatible endpoint off by default.
- Phase 1 agent: Qwen tool calling in the DashScope client, Go agent loop with budgets, tool registry, memory, clarifying questions, Taglish glossary, answer checker with sources, SSE steps.
- Phase 2 learning: feedback on every answer/draft, review queue, eval suite (CI + nightly), versioned prompts/glossary, confirmed memory, capped ranking votes.
- Phase 3 enterprise/proactive: admin settings and usage, privacy notice and export/delete, morning briefing via existing daily ops + push.
- Phase 4 phone UX in the PWA (content-only).

## What does NOT change
Provider (Qwen via DashScope), approve-first, no auto-post, no SQL/shell/HTTP tools, no outside chat apps, no Python/Node service, existing Baiko features (Smart RFQ, map import, serial/lot, doc seeds, @mentions, history, attachments, Financial Insights retell), nav/shell/routes.

## Out of scope
Embeddings/pgvector (Phase 5, only if evals need it), outside messaging channels, model fine-tuning, autonomous writes.

## Done when
All checks in `tasks.md` pass per phase, John signs off at each stop point, and `web/e2e/copilot-seeds.spec.ts` plus all existing copilot/helpassistant tests stay green.
