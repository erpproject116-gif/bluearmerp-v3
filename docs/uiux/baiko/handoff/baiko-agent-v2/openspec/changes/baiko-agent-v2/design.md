# Design — baiko-agent-v2

<!-- nav-keep-as-is -->
See handoff package: `specs/ARCHITECTURE.md`, `specs/DATA-MODEL.md`, `specs/API-CONTRACTS.md`, `specs/TOOL-CATALOG.md`, `specs/SECURITY-THREAT-MODEL.md`, `specs/SELF-LEARNING-AND-EVALS.md`, `UI-SPEC.md`, `mockups/`.

## Key decisions
1. Agent loop in Go inside `api/internal/modules/copilot/agent`; no framework, no extra service.
2. The model proposes, the server disposes: every tool call is validated against the registry and the user's permissions; writes are stored drafts only.
3. Approve by `draft_id` + idempotency key; legacy body approve behind `COPILOT_LEGACY_APPROVE` for one release.
4. Branch scope via `platform/auth/datascope.ApplyUserScopesSQL` or module read functions.
5. Masking before DashScope with per-run token map; unmask only for the final answer to the user.
6. SSE with AG-UI-style events; JSON mode kept.
7. Self-learning = reviewed, versioned content changes + confirmed memory. Never permissions or safety.
8. Admin UI as tabs inside the existing Help feedback admin page content (no new route) — pending John's OK.

## Migration order
core (settings, runs, steps, drafts, audit columns, session summary) → permission seed → learning tables. Each with rollback.

## Rollout
Feature flags: `COPILOT_AGENT_ENABLED` (env, default false) + `copilot_settings.enabled` per company. Pilot on demo tenant, then John's tenant, then all.
