---
name: project-memory-and-handoff
description: Use when working across multi-session coding tasks or switching between coding agents to maintain lightweight, git-friendly project state, decisions, and cold-start handoffs.
---

# Project Memory and Handoff

Keep durable engineering context across sessions and across different coding agents using plain Markdown files—no background daemons, vector databases, or tool-specific hooks.

## When to Use

- Multi-day or multi-session projects where context resets between runs.
- Handing work off between different agents or developers (e.g., planner → implementer → reviewer).
- Recording architectural decisions and recurring gotchas so nobody repeats solved mistakes.

## Directory Layout

Create `.agent-memory/` at the repo root (add to `.gitignore` for personal scratchpads, or commit it when shared with a team):

```text
.agent-memory/
├── STATE.md         # Current goal, active branch/SHA, what works, next 3 actions (<= 60 lines)
├── DECISIONS.md     # Append-only log of key architectural/product decisions with rationale
├── KNOWN_ISSUES.md  # Active bugs, flaky tests, environment quirks, and workarounds
└── HANDOFF.md       # Concrete cold-start brief written at the end of a session
```

## Workflow

### Step 1: 60-Second Cold-Start Resume (Session Start)
Before reading random source files or asking the user to repeat themselves:
1. Read `.agent-memory/STATE.md` and `.agent-memory/HANDOFF.md` (if present).
2. Run a **staleness check**: compare the recorded git SHA/date in `STATE.md` against `git log -n 5 --oneline` and `git status`.
3. If commits happened after the recorded SHA, inspect `git diff --stat <recorded-sha>..HEAD` and reconcile `STATE.md` before acting.
4. Skim `DECISIONS.md` and `KNOWN_ISSUES.md` only for areas touching your current task.

### Step 2: Record Decisions When Made (Not at the End)
Whenever a non-obvious choice is made (library selection, schema design, rejected alternative, user constraint), append one entry to `DECISIONS.md`:
```markdown
### [YYYY-MM-DD] D-04: Use Redis sliding window for login rate limits
- **Decision:** Reuse existing `src/lib/redis.ts` instead of in-memory Map.
- **Why:** App runs multiple instances behind load balancer; in-memory state drifts.
- **Rejected:** Express-rate-limit memory store.
- **Status:** Active
```
Never silently overwrite old decisions—mark superseded ones `Status: Superseded by D-XX`.

### Step 3: Write a Clean Handoff Before Stopping
Before ending a long session or switching agents, update `STATE.md` and write `HANDOFF.md` containing:
1. **Current Git Context**: branch, HEAD SHA, dirty/staged files.
2. **Completed & Verified**: exact features/fixes finished + exact test commands that passed.
3. **In Progress / Blocked**: exact file:line where work stopped and any open blockers.
4. **Exact Next Step**: the first concrete command or edit the next session should run.
5. **Do Not Repeat**: dead-end approaches already ruled out (with why they failed).

## Hard Rules

- **Strict size budgets**: `STATE.md` <= 60 lines; `HANDOFF.md` <= 80 lines. Prune completed tasks out of `STATE.md` into git history.
- **No secrets or credentials**: Never store API keys, tokens, passwords, or private customer data in `.agent-memory/`.
- **Facts over transcripts**: Store verified conclusions, commands, and file paths—never dump raw chat logs.
- **Always stamp SHA + date**: Unstamped memory rots silently and misleads future sessions.

## Anti-Patterns

- Letting `STATE.md` grow into a 900-line chronological diary nobody reads.
- Trusting stale memory over actual code/git state without checking `git status` and HEAD SHA.
- Leaving vague handoffs like "continue working on auth" with no file paths or verification status.

## Done Definition

- [ ] At session start: existing memory was read and checked against current git HEAD.
- [ ] New architectural/user constraints were appended to `DECISIONS.md` with rationale.
- [ ] At session end: `STATE.md` (<= 60 lines) and `HANDOFF.md` (<= 80 lines) are updated with current SHA, verified status, ruled-out dead ends, and the exact next step.
- [ ] Zero secrets or raw logs written to `.agent-memory/`.

## Short Example

```markdown
# HANDOFF (2027-01-01, branch: feat/rate-limit, HEAD: a1b2c3d)
- **Verified:** `src/auth/rateLimit.ts` + unit tests pass (`vitest run src/auth/rateLimit.test.ts` -> 8/8).
- **Stopped at:** Wiring middleware into `src/routes/login.ts:42` (not yet edited).
- **Next step:** Mount `loginRateLimiter` before `verifyPassword`, then run `npm test`.
- **Ruled out:** In-memory store (fails multi-replica test).
```

---
*Inspired by thedotmack/claude-mem and affaan-m/everything-claude-code.*
