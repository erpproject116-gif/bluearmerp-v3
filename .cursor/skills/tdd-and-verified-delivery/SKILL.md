---
name: tdd-and-verified-delivery
description: Use when implementing code changes, bug fixes, or preparing to ship so every change is test-driven, freshly verified after the final edit, and safe to merge.
---

# TDD and Verified Delivery

Build code through tight test-first loops and never claim completion without fresh, observed verification output run after the last edit.

## When to Use

- Implementing features, business logic, parsers, APIs, or bug fixes.
- Preparing a branch or commit for merge, PR, or release.

**Pragmatic exception:** For pure visual layout spikes or throwaway prototypes, build the spike first, then lock the kept behavior with characterization tests before merging.

## Workflow

### Phase 1: RED — Write a Failing Test First
1. Translate the requirement or bug into the smallest concrete test case that proves the behavior.
2. Run the test and **confirm it fails for the right reason** (e.g., assertion mismatch or missing behavior—not a syntax error or broken import).
3. Choose the right test level:
   - **Unit test**: pure logic, transformations, edge cases, validation rules.
   - **Integration test**: API routes, DB queries, auth boundaries, component interaction.
   - **Characterization test**: legacy code without tests—capture current behavior before refactoring.

### Phase 2: GREEN — Make It Pass Simply
1. Write the minimal production code required to turn the failing test green.
2. Do not alter the test to weaken its assertion just to pass.
3. Run the new test AND the related suite to verify zero regressions.

### Phase 3: REFACTOR — Clean Up Under Green
1. Remove duplication, clarify names, and tighten types while keeping behavior identical.
2. Re-run tests immediately after refactoring.

### Phase 4: Zero-Trust Verification Gate
Before claiming "done", "fixed", or "passing", run the **actual** verification commands after your **final** edit:
1. Automated tests (unit + integration relevant to the change).
2. Type check / linter / compiler build.
3. If runtime behavior changed (CLI, server, script), execute a real end-to-end smoke check.

### Phase 5: Ship & Release Checklist
Before committing, opening a PR, or delivering artifacts:
- [ ] `git diff` inspected line by line (no debug logs, stray files, or unintended edits).
- [ ] Secret scan passed (no API keys, tokens, credentials, or `.env` files staged).
- [ ] Docs/README/API contracts updated if public behavior changed.
- [ ] Rollback plan stated in 1 line (e.g., `git revert <sha>` or reversible migration note).

## Hard Rules

- **No stale proof**: A test run from *before* your last edit does not count. Re-run after any change, even a one-line comment or import tweak.
- **No "should pass" claims**: Report exact commands run and exact observed results (counts, exit codes). If something could not be run, state explicitly what was NOT tested.
- **Never delete or skip failing tests** (`.skip`, `xfail`) to force a green build.
- **Test behavior, not implementation trivia**: Assert outputs, state changes, and contracts—not private method call counts that break on harmless refactors.

## Anti-Patterns

- Writing tests after the fact that merely mirror buggy implementation logic.
- Mocking everything so thoroughly that the test passes even when the real integration is broken.
- Running only one file's test and claiming "all tests pass" without running the wider suite or build.
- Shipping a PR with no description of what was verified or how to undo it.

## Done Definition

- [ ] New behavior or bug fix is covered by a test that failed before the fix and passes after.
- [ ] Full relevant test suite, typecheck, and build passed **after the final edit**.
- [ ] `git diff` and secret scan are clean.
- [ ] Delivery summary reports exact verification commands, pass/fail counts, any untested gaps, and rollback note.

## Short Example

**Bug:** "Discount code `SAVE10` crashes when cart subtotal is `0`."
1. **RED:** Add test `applyDiscount(0, "SAVE10")` expecting `{ total: 0, discount: 0 }`. Run `vitest run src/cart.test.ts` → fails with `ZeroDivisionError`.
2. **GREEN:** Guard `if (subtotal <= 0) return { total: 0, discount: 0 }` in `src/cart.ts`. Re-run → 14/14 passing.
3. **VERIFY:** Run `npm run typecheck && npm test` after final edit → exit 0, 142/142 tests pass.
4. **REPORT:** State exact commands, results, and `git revert` rollback note.

---
*Inspired by obra/superpowers, addyosmani/agent-skills, affaan-m/everything-claude-code, and garrytan/gstack.*
