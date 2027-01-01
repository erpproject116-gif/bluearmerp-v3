---
name: minimal-surgical-code
description: Use when writing, editing, or refactoring code to produce the smallest complete diff, stay strictly inside task file boundaries, and eliminate over-engineering.
---

# Minimal Surgical Code

Solve the entire task with the least new code and the tightest possible diff. Every changed line must trace directly to the user's request.

## When to Use

- Any feature implementation, bug fix, refactor, or dependency decision.
- Whenever a task risks bloat, speculative abstractions, or drive-by edits to unrelated code.

## Workflow

### Step 1: Declare Your Write Scope First
Before editing any file, inspect the codebase and list:
1. **Target files**: The exact files this task must modify or create.
2. **Impact surface**: Every caller, export, test, fixture, type, or config affected by your change (verify with grep/search).
3. **Off-limits files**: Adjacent modules you will NOT touch, even if you notice style flaws or old dead code.

If you later discover a file outside your declared scope must change, state why explicitly before editing it.

### Step 2: Walk the 7-Rung "Least Code" Ladder
Stop at the **first** rung that cleanly and completely solves the problem:
1. **Delete or omit**: Does this feature, option, or wrapper even need to exist? Cut unrequested flexibility.
2. **Reuse existing repo code**: Is there already a helper, component, hook, or service in the project? Use it.
3. **Platform / standard library**: Does the language runtime, OS, SQL engine, or browser already do this natively?
4. **Installed dependency**: Does a package already in `package.json` / `pyproject.toml` / `Cargo.toml` solve it? Never install a new dependency for a handful of lines.
5. **Configuration over code**: Can an existing config flag or declarative rule handle it?
6. **Clear single expression**: Can it be expressed cleanly in 1–5 obvious lines (not clever golf)?
7. **Minimal custom code**: Write the simplest direct implementation that handles real edge cases.

### Step 3: Make Surgical Edits
- Match surrounding code style, naming, and folder conventions—even if you prefer another style.
- Do not reformat, rename, or "clean up" untouched lines in the same file.
- Remove imports, variables, or helpers that **your** edit made unused; leave pre-existing dead code alone (mention it in one line if relevant).
- For bug fixes: grep all callers of the buggy function first and fix the root cause once at the shared source.

### Step 4: Verify Completeness & Disclose Limits
- Run the relevant tests/build to confirm every affected caller and fixture still passes.
- If a shortcut has a known scaling or edge-case limit, leave a one-line comment: `// shortcut: <limit>; upgrade when <trigger>`.
- End your response with a brief **Scope & Risk Note** (1–2 lines): anything intentionally skipped, untested, or worth watching.

## Hard Rules (Never Cut These to Save Lines)

- **Trust-boundary validation**: Always validate external inputs (HTTP, CLI, files, webhooks, DB untrusted fields).
- **Data-loss & security guards**: Never strip error handling, auth checks, transactions, or sanitization.
- **Accessibility & user-facing correctness**: Keep keyboard support, semantic labels, and accurate error states.
- **Tests for non-trivial logic**: Any new branch, parser, state transition, money/security calculation, or bug fix gets a focused test.
- **Readability over golf**: A dense one-liner that takes 30 seconds to decode is worse than 5 clear lines.

## Anti-Patterns

- Creating `BaseManagerFactory` or a generic plugin interface for a single concrete use case.
- Adding feature flags, CLI options, or config keys nobody asked for.
- Refactoring an entire module while fixing a 3-line bug, turning a reviewable diff into 400 lines of noise.
- Swallowing errors (`catch {}`) to keep code short.

## Done Definition

- [ ] Every modified file was in the declared task scope (or explicitly justified).
- [ ] Every changed line traces directly to the request; `git diff --stat` shows zero drive-by edits.
- [ ] No new dependencies were added when stdlib or existing packages sufficed.
- [ ] Validation, error handling, security, and tests for non-trivial logic remain intact.
- [ ] Final reply includes a 1–2 line Scope & Risk Note.

## Short Example

**Task:** "Format invoice dates as `YYYY-MM-DD` in the CSV export."
- **Bad (bloated):** Install `dayjs`, create `src/utils/dateFormatter.ts` with timezone/locale config options, refactor 3 other exporters.
- **Good (surgical):** Scope = `src/export/invoiceCsv.ts` + `src/export/invoiceCsv.test.ts`. Use `date.toISOString().slice(0, 10)` (or existing repo date helper if present), add 1 unit test covering UTC boundary, touch nothing else.

---
*Inspired by davidwisniewski001/ponytail, forrestchang/andrej-karpathy-skills, addyosmani/agent-skills, and floomhq/agent-scope.*
