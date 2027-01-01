---
name: spec-and-plan-first
description: Use when starting any non-trivial feature, refactor, or architecture change so requirements, constraints, and verifiable steps are locked before writing code.
---

# Spec and Plan First

Prevent wasted implementation by turning vague ideas into a tight specification and an atomic, verifiable execution plan before touching source files.

## When to Use

- New features, multi-file refactors, schema changes, or API design.
- Requests with ambiguous acceptance criteria, hidden edge cases, or multiple valid approaches.
- Any task estimated to touch more than two files or change external behavior.

**Skip this ceremony** for obvious one-file bug fixes, typos, or strictly mechanical edits where requirements are already unambiguous.

## Workflow

### Step 1: Challenge the Premise (Max 5 Questions)
Before proposing a solution, inspect the relevant existing code, then surface only high-leverage unknowns:
1. Identify the single riskiest assumption or constraint the design stands or falls on.
2. Check for existing modules, types, or conventions in the repo that constrain the solution.
3. If ambiguity materially affects scope, data model, security, or user behavior, ask **at most 5 concrete questions**—each with a recommended default so the user can simply say "use defaults."
4. If a simpler approach achieves 90% of the value at 20% of the complexity, state it explicitly and push back once.

### Step 2: Lock the Specification
Write a compact spec (inline for medium tasks, or in `docs/specs/<slug>.md` for large work):
- **Problem & Goal**: 2–3 sentences stating what changes and why.
- **In Scope / Out of Scope**: Explicit bullet lists to prevent scope creep.
- **Domain Terms & Invariants**: Define non-obvious terms and rules that must never break (e.g., idempotency, auth boundaries, backwards compatibility).
- **Acceptance Criteria**: Concrete, testable behaviors (inputs → expected outputs/states).
- **Constraints**: Performance, security, dependency, or compatibility limits.

### Step 3: Write an Atomic, Verifiable Plan
Break the implementation into small, ordered slices. Every step MUST specify:
- **Files to touch** (exact paths).
- **Change summary** (1–2 lines).
- **Verification command or check** (exact test, build, or assertion proving the step works).

```markdown
1. Add validation schema in `src/orders/schema.ts`
   - Verify: `npm test -- src/orders/schema.test.ts` (invalid payloads rejected)
2. Wire schema into `POST /orders` handler in `src/orders/route.ts`
   - Verify: `npm test -- src/orders/route.test.ts` (400 on bad input, 201 on valid)
3. Update API contract docs in `docs/api.md`
   - Verify: `git diff docs/api.md` matches handler response shape
```

### Step 4: Go / No-Go Gate
- For small/medium tasks with clear requirements: state the plan briefly and proceed unless a major tradeoff needs user sign-off.
- For high-risk, irreversible, or architectural tasks: pause after presenting the spec and plan, wait for explicit approval, and write **zero code** until approved.

## Hard Rules

- **No silent guessing**: Never pick between two materially different interpretations without stating your assumption.
- **No code before spec**: Do not edit source files while still resolving core requirements.
- **Every step has a check**: A plan step with "make it work" or no verification command is invalid.
- **Cap interrogation**: Never ask a 20-question intake form; cluster related questions and provide sensible defaults.

## Anti-Rationalization Checklist

| Excuse | Reality |
|---|---|
| "This is straightforward, I'll just start coding." | Multi-file work without a written scope almost always leaks into unrelated files or misses an edge case. |
| "I'll figure out verification after it's built." | Unverifiable steps hide broken assumptions until the end of the session. |
| "Let me add extra configurability just in case." | Speculative flexibility belongs in Out of Scope until requested. |

## Done Definition

- [ ] Existing code and constraints were read before designing.
- [ ] Assumptions and tradeoffs were surfaced explicitly.
- [ ] Scope, out-of-scope, invariants, and acceptance criteria are written down.
- [ ] Every plan step names target files and an exact verification command.
- [ ] User approved the plan (for high-risk or ambiguous work) before implementation began.

## Short Example

**Request:** "Add rate limiting to our login endpoint."
- **Premise check:** Repo uses Express + Redis (already in `src/lib/redis.ts`). Ask only: (1) Limit by IP, email, or both? *Default: IP + normalized email.* (2) Threshold? *Default: 10 attempts / 15 min, return 429 with `Retry-After`.*
- **Out of scope:** CAPTCHA, account lockout emails, admin UI.
- **Plan:** 3 atomic steps (Redis sliding-window helper + unit test → Express middleware on `/auth/login` + integration test → verify existing auth suite stays green).

---
*Inspired by obra/superpowers, mattpocock/skills, garrytan/gstack, addyosmani/agent-skills, and forrestchang/andrej-karpathy-skills.*
