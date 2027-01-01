---
name: mcp-server-engineering
description: Use when designing, building, or auditing a Model Context Protocol (MCP) server in TypeScript or Python so tools are workflow-oriented, strictly typed, bounded, and tested.
---

# MCP Server Engineering

Design and build reliable, token-efficient MCP servers that agents can actually use well—avoiding bloated 1:1 REST wrappers, unbounded payloads, and cryptic error messages.

## When to Use

- Creating a new MCP server to expose an API, database, CLI, or internal service to coding/AI agents.
- Refactoring or auditing an existing MCP server whose tools confuse agents or blow up context windows.

## Workflow

### Phase 1: Workflow-Oriented Tool Design (Before Coding)
1. **Design for agent goals, not raw endpoints**: Group multi-step API calls into cohesive tools (e.g., `search_and_summarize_issues` or `get_order_details` rather than 6 tiny ID-lookup endpoints).
2. **Name cleanly & consistently**: Use `<service>_<verb>_<noun>` in snake_case (e.g., `billing_list_invoices`, `billing_get_invoice`). Avoid ambiguous names like `query` or `run`.
3. **Annotate every tool's risk profile**:
   - `readOnlyHint`: true for pure reads.
   - `destructiveHint`: true for deletes, overwrites, sends, or spend.
   - `idempotentHint`: true only if repeating the exact call causes no extra side effects.
   - `openWorldHint`: true if it talks to external networks/services.

### Phase 2: Strict Schemas & Bounded Responses
1. **Validate inputs strictly**: Use Zod (TypeScript) or Pydantic v2 (Python) with clear `.describe()` text on every field, explicit enums, min/max bounds, and sensible defaults.
2. **Bound every output**:
   - Enforce pagination (`limit` with safe default e.g. 20 and hard max e.g. 100, plus `cursor` / `next_offset` and `has_more`).
   - Truncate giant text/blob fields cleanly with a clear notice (`truncated: true, total_bytes: ...`) so one tool call never floods an agent's context window.
   - Support concise vs detailed response modes when records are large.
3. **Write actionable errors**: Return structured, self-correcting error messages telling the agent *what* failed and *how to fix the call* (e.g., `"Invalid date '2027/01/01'. Use ISO-8601 YYYY-MM-DD."`), never raw stack traces or secret-bearing dumps.

### Phase 3: Transport, Auth & Security Hygiene
1. **Choose the right transport**:
   - Local CLI/desktop integrations → `stdio` (never write debug logs to `stdout`—log exclusively to `stderr`!).
   - Remote/shared services → Streamable HTTP with TLS, proper auth headers, and origin validation.
2. **Never hardcode secrets**: Read API keys/tokens from environment variables; fail fast at startup with a clear message if required vars are missing.
3. **Protect trust boundaries**: Sanitize SQL/shell/file-path parameters inside tools; never expose an arbitrary `exec_sql` or `run_shell` tool without explicit read-only/sandbox constraints.

### Phase 4: Automated Smoke & Agent Evaluation
1. **Build & schema check**: Verify the server compiles/imports cleanly and `tools/list` returns valid JSON schemas for every tool.
2. **Protocol smoke test**: Call at least one read tool, one invalid-input case (confirming actionable error), and one pagination/truncation boundary via an MCP client or inspector script.
3. **Agent-usability eval**: Draft 5 realistic, read-only end-to-end questions requiring multi-field lookup or filtering, and verify an agent can answer all 5 accurately using only your tool descriptions and outputs.

## Hard Rules

- **Zero `stdout` logging on `stdio` servers**: Any stray `console.log` / `print` corrupts JSON-RPC framing. Always log to `stderr`.
- **Every list tool MUST paginate**: Unbounded `SELECT *` or full-list dumps are forbidden.
- **No secret leakage**: Strip auth headers, tokens, and internal credentials from error messages and logs.
- **Confirm before destructive defaults**: Destructive tools must clearly declare `destructiveHint: true` and require explicit target IDs (never default to "delete all").

## Anti-Patterns

- Auto-generating 80 thin MCP tools directly from an OpenAPI spec, overwhelming tool selection.
- Returning 500 KB of raw JSON when the agent only needed 5 summary fields.
- Throwing generic `"Error 400: Bad Request"` without saying which parameter was wrong.

## Done Definition

- [ ] Tool list is workflow-oriented, consistently named, and carries accurate safety annotations.
- [ ] All inputs validated with Zod/Pydantic + field descriptions; all list/text outputs bounded and paginated.
- [ ] `stdio` servers emit zero non-protocol bytes on `stdout`; secrets loaded from env only.
- [ ] Build passes and automated smoke tests verify `tools/list`, valid call, invalid-input error, and truncation/pagination.

## Short Example

```ts
server.registerTool("tickets_list", {
  description: "List support tickets filtered by status and assignee. Returns paginated summaries.",
  inputSchema: z.object({
    status: z.enum(["open", "pending", "closed"]).default("open").describe("Ticket status filter"),
    limit: z.number().int().min(1).max(50).default(20).describe("Max tickets per page"),
    cursor: z.string().optional().describe("Pagination cursor from previous response"),
  }),
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
}, async ({ status, limit, cursor }) => { /* bounded query -> { items, nextCursor, hasMore } */ });
```

---
*Inspired by anthropics/skills (mcp-builder).*
