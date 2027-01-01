---
name: codebase-knowledge-map
description: Use when onboarding to an unfamiliar or large repository to build a compact, reusable architecture and dependency map so future tasks orient fast without re-reading every file.
---

# Codebase Knowledge Map

Build a high-signal, persistent `CODEBASE_MAP.md` of any repository—combining deterministic static indexing with verified architectural insights—so agents and engineers orient in seconds instead of burning tokens re-scanning files.

## When to Use

- First time working in an unfamiliar, medium, or large codebase.
- Before a major refactor, migration, or architectural review.
- When repeated sessions keep re-discovering the same entry points and module relationships.

## Workflow

### Step 1: Run Deterministic Static Indexing
Run the included zero-dependency Python 3 script (or equivalent file/grep scan if Python is unavailable) to extract the directory layout, largest files, and import/dependency graph:

```bash
python3 <skill-dir>/scripts/map_repo.py . --out .agent-memory/repo-index.json
```

This skips `node_modules`, `.git`, `dist`, `build`, `.venv`, and lockfiles, giving you exact file counts, languages, top imported "hub" files, and entry-point candidates in seconds.

### Step 2: Inspect Entry Points & Core Flows
Read only the high-centrality files first (never read the whole repo blindly):
1. Project manifest (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `Makefile`) — runtime, scripts, key dependencies.
2. Application entry points (servers, CLI mains, route tables, app roots).
3. Core data models / schemas / migrations.
4. Shared infrastructure (auth, DB client, queues, config loader).

### Step 3: Write `CODEBASE_MAP.md`
Save a compact map (target 80–180 lines) at `CODEBASE_MAP.md` or `.agent-memory/CODEBASE_MAP.md` with these exact sections:
1. **Metadata**: Git HEAD SHA, date, primary languages/frameworks, test & build commands.
2. **System Overview** (3–5 sentences): What the app does and how requests/data flow end to end.
3. **Directory & Module Map**: Table of top-level folders → responsibility → key entry files.
4. **High-Centrality "God Nodes"**: The 5–10 most-imported or highest-blast-radius files, with a 1-line warning on what breaks if changed.
5. **Key Flows & Boundaries**: 2–4 critical execution paths (e.g., Auth flow, Checkout flow, Background job) with exact `file:symbol` hops.
6. **Conventions, Gotchas & Fragile Areas**: Non-obvious patterns, hidden coupling, or legacy quirks discovered during inspection.
7. **Verification Tags**: Mark every claim as `[verified]` (directly read in code) or `[inferred]` (deduced from names/structure without reading internals).

### Step 4: Keep It Fresh Incrementally
On later sessions, check `git diff --stat <mapped-sha>..HEAD`. Only re-inspect and update sections whose files changed—never regenerate the whole map from scratch unless structure changed drastically.

## Hard Rules

- **Honest confidence tags**: Never present an `[inferred]` guess as a `[verified]` fact.
- **Token discipline**: Keep `CODEBASE_MAP.md` under ~200 lines; link to deeper module notes rather than dumping raw file listings.
- **No external paid services or vector DBs**: Everything stays plain text/JSON inside the repo.
- **Ignore generated artifacts**: Never pollute the map with `dist/`, `build/`, `coverage/`, or lockfiles.

## Anti-Patterns

- Listing every single file in the repo with boilerplate 1-line descriptions.
- Summarizing from `README.md` alone without verifying against actual source files (READMEs drift).
- Regenerating the entire map on every tiny PR instead of updating incrementally from git diff.

## Done Definition

- [ ] Static index generated (file/language/import hubs identified).
- [ ] Entry points, schemas, and key runtime commands verified directly from source.
- [ ] `CODEBASE_MAP.md` written with git SHA, module table, god nodes, key flows, and `[verified]`/`[inferred]` tags.
- [ ] Map is concise (<200 lines) and immediately actionable for the next coding task.

## Short Example

```markdown
## High-Centrality Files
| File | Inbound Imports | Role & Blast Radius |
|---|---:|---|
| `src/db/client.ts` | 34 | Shared Postgres pool; changing timeout/SSL affects all API routes [verified] |
| `src/auth/session.ts` | 21 | Session cookie + RBAC guard; touches every protected handler [verified] |
```

---
*Inspired by Graphify-Labs/graphify, mattpocock/skills, and affaan-m/everything-claude-code.*
