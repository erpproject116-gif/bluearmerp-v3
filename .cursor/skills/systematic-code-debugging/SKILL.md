---
name: systematic-code-debugging
description: Use when diagnosing bugs, crashes, flaky tests, or unexpected runtime behavior so root causes are proven with evidence before applying fixes.
---

# Systematic Code Debugging

Eliminate shotgun edits and guess-and-pray fixes by isolating the exact root cause with bounded evidence before modifying production code.

## When to Use

- Bugs, exceptions, wrong outputs, regressions, race conditions, or flaky tests.
- Any failure where the first glance does not prove *why* it happens.

*(For business/analytics metric drops rather than software bugs, use a data root-cause analysis workflow instead.)*

## Workflow

### Phase 1: Minimal Reproduction & Blast Radius
1. Capture the exact failure: error message, stack trace, input payload, environment, and frequency (deterministic vs intermittent).
2. Create the smallest reliable reproduction (a failing test, CLI command, or minimal fixture).
3. Identify the blast radius: which inputs, callers, or environments trigger it, and which do not.

### Phase 2: Backward Evidence Tracing (No Edits Allowed Yet)
Follow the **Evidence → Finding → Path** chain:
1. Start at the failure point (crash line or wrong output) and trace backward through the call stack and data flow.
2. Inspect actual runtime values (logs, assertions, git bisect, or temporary read-only probes)—never assume a variable holds what its name suggests.
3. For regressions, check recent commits (`git log -n 10 --oneline <file>` or `git bisect`) to find the exact introducing change.
4. For timing/flaky bugs, look for shared mutable state, unawaited promises, fixed `sleep()` calls, or clock/order dependencies.

### Phase 3: Single-Variable Hypothesis Testing (Budget: Max 3)
1. State one falsifiable hypothesis: *"If X is the cause, then observing Y will show Z."*
2. Test that single hypothesis cleanly without mixing unrelated changes.
3. Record what was observed and **the limits of what was checked**.
4. **Hard stop after 3 failed hypotheses:** Do not keep patching blindly. Pause, summarize all 3 ruled-out hypotheses and observed evidence, and widen investigation (or escalate to the user with concrete options).

### Phase 4: Root-Cause Fix + Regression Test + Defense-in-Depth
1. Fix the bug at its **origin** (where invalid state enters or invariant breaks), not by papering over downstream symptoms.
2. Add a permanent regression test reproducing the original failure.
3. Where appropriate, add a lightweight defense-in-depth guard (e.g., input validation at boundary, condition-based wait instead of fixed sleep, explicit assertion on impossible state).
4. Remove all temporary debug instrumentation and re-run the full relevant test suite.

## Hard Rules

- **No edits before reproduction** (unless the bug cannot be reproduced locally, in which case state that limit explicitly and gather production/log evidence first).
- **One variable at a time**: Never bundle 4 speculative edits into one test run.
- **Replace sleeps with conditions**: Never "fix" a flaky test by increasing `sleep(500)` to `sleep(5000)`; poll or await the actual state condition with a bounded timeout.
- **Report evidence with limits**: Cite exact file:line, command output, and explicitly state what environments or paths were *not* exercised.

## Anti-Patterns

- Catching and silencing an exception without understanding why it was thrown.
- Adding a null-check five functions downstream when the real bug is an uninitialized value at the parser boundary.
- Declaring a flaky bug "fixed" after 1 passing run instead of stress-running it (e.g., 10–20 iterations).
- Leaving `console.log` / `print` probes in the final diff.

## Done Definition

- [ ] Root cause is proven by concrete observed evidence (file:line + runtime/test proof).
- [ ] Fix addresses the root cause, not a downstream symptom.
- [ ] Regression test fails without the fix and passes with it (and passes repeated runs if originally flaky).
- [ ] Temporary debug logs are removed and full relevant checks pass.
- [ ] Report states: Root Cause, Evidence, Fix, Verification, and Limits of Testing.

## Short Example

**Symptom:** Checkout intermittently charges twice on slow mobile networks.
- **Repro:** Simulate 3s server delay + double click on Submit in integration test → 2 `POST /charge` calls succeed.
- **Trace:** `CheckoutButton` disables state asynchronously after `await fetch`, AND `POST /charge` lacks an idempotency key check.
- **Root Cause:** Missing server-side idempotency enforcement (UI disable alone cannot protect against retries/network replays).
- **Fix:** Require `Idempotency-Key` header in `POST /charge` backed by unique DB constraint (root fix) + disable button synchronously on click (defense-in-depth) + concurrent-request regression test.

---
*Inspired by obra/superpowers, mattpocock/skills, morluto/rea, and zhaoxuya520/reverse-skill.*
