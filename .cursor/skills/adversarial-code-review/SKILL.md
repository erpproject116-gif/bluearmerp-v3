---
name: adversarial-code-review
description: Use when reviewing a diff, pull request, or branch—or responding to review comments—to catch provable bugs, spec drift, and architectural flaws without bikeshedding.
---

# Adversarial Code Review

Find real bugs, missing requirements, and structural risks through a disciplined two-pass review—separating provable defects from subjective design choices.

## When to Use

- Reviewing your own branch before opening a PR or merging.
- Reviewing someone else's PR, commit range, or uncommitted changes.
- Evaluating and responding to incoming code review feedback.

## Workflow: Conducting a Review

### Step 1: Gather Full Context
1. Inspect the complete diff (including uncommitted changes if reviewing locally: `git diff` + `git status`).
2. Read the original requirement, issue, or spec so you can judge compliance, not just syntax.
3. Read surrounding callers and tests for every modified function—never review a hunk in isolation.

### Step 2: Pass 1 — Spec & Scope Compliance
Check before looking at code style:
- Does the change actually fulfill every acceptance criterion?
- Are there unrequested changes, drive-by refactors, or files touched outside task scope?
- Are breaking changes to public APIs, schemas, or configs documented and backwards-compatible (or explicitly approved)?

### Step 3: Pass 2 — Adversarial Engineering Lenses
Scan the diff through five focused lenses (skip irrelevant lenses):
1. **Correctness & Edge Cases**: null/empty inputs, off-by-one bounds, timezone/locale, integer overflow, partial failures.
2. **Data Integrity & Concurrency**: missing transactions, race conditions, non-idempotent retries, silent data truncation or loss.
3. **Security & Trust Boundaries**: missing authz/authn checks, unsanitized external input, secret exposure, overly broad permissions.
4. **Performance & Resource Leaks**: N+1 queries, unbounded loops/payloads, unclosed handles/listeners, missing timeouts.
5. **Architecture & Maintainability**: leaky abstractions, shallow pass-through wrappers, duplicated source of truth, missing tests for risky branches.

### Step 4: Classify Every Finding Strictly
Group findings into three buckets—**never mix them**:
- **Blocker (Provable Bug / Security / Data Loss)**: Must cite `file:line`, concrete failure scenario (input → broken outcome), and minimal fix.
- **Design Choice (Tradeoff / Architecture)**: State both options and ask the author—do **not** silently rewrite during review.
- **Nit (Optional Polish)**: Prefix with `[nit]` and keep to at most 3 items; never block a merge on nits.

## Workflow: Receiving Review Feedback

When responding to review comments on your own code:
1. **Verify before agreeing**: Reproduce the reviewer's scenario or check the code; do not blindly apply suggestions.
2. **Push back with evidence**: If a suggestion breaks an invariant, adds unnecessary complexity, or misunderstands a constraint, explain calmly with exact file/line or test evidence.
3. **Apply & re-verify**: For accepted changes, update code + tests and re-run the suite after the final edit.

## Hard Rules

- **No silent auto-edits during review**: Report findings first; only modify code when the user explicitly asked for fixes or after separating provable fixes from design questions.
- **Evidence required**: "This might be slow" or "could be cleaner" is not a valid blocker. Show the concrete failure mode or measurable cost.
- **Acknowledge limits**: Explicitly state what you did NOT verify (e.g., "Did not run end-to-end DB migration locally").

## Anti-Patterns

- Style-policing formatting that a linter should handle while missing a missing auth check.
- Approving a diff without checking its callers or tests.
- Sycophantic review responses ("Great catch, fixed!") that introduce regressions without running tests.

## Done Definition

- [ ] Full diff, spec/requirements, and affected callers were read.
- [ ] Pass 1 (spec/scope) and Pass 2 (5 engineering lenses) completed.
- [ ] Findings are separated into **Blocker**, **Design Choice**, and **Nit**, each with `file:line` and concrete impact.
- [ ] Clear verdict given: **Approve**, **Approve with minor fixes**, or **Request Changes**, plus explicit review limits.

## Short Example

- **Blocker — `src/billing/refund.ts:48`:** `refundOrder()` checks `order.userId === req.user.id` only when `req.user.role !== "support"`, but `req.user.role` comes from an unsigned cookie header instead of the verified session object. *Failure:* any caller setting `X-Role: support` can refund arbitrary orders. *Fix:* read role exclusively from `req.session.role`.
- **Design Choice — `src/billing/refund.ts:72`:** Retry backoff is hardcoded to 3 attempts; confirm whether partial refunds should queue asynchronously or fail fast.

---
*Inspired by garrytan/gstack, obra/superpowers, addyosmani/agent-skills, mattpocock/skills, and msitarzewski/agency-agents.*
