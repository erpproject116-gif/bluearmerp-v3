---
name: skill-authoring-and-eval
description: Use when creating, upgrading, or auditing a reusable agent skill (SKILL.md) so it triggers accurately, stays concise, works across tools, and measurably improves output quality.
---

# Skill Authoring and Eval

Create high-leverage, tool-agnostic `SKILL.md` packages that measurably outperform a baseline agent without bloating context or locking into a single vendor's hooks or slash commands.

## When to Use

- Turning a recurring multi-step engineering workflow into a reusable skill.
- Upgrading, merging, or auditing an existing `SKILL.md` that is too vague, too long, or fails to trigger reliably.

## Workflow

### Step 1: Define Trigger & Scope First
1. Identify the exact recurring failure mode this skill prevents (if the base model already does it reliably without instructions, you don't need a skill).
2. Write the YAML frontmatter with **only** `name:` (kebab-case slug) and `description:` (one line, <= 200 characters, starting with `Use when ...`).
3. Ensure the description names concrete situations and keywords so the agent loads it when needed—and skips it when unrelated.

### Step 2: Structure for Progressive Disclosure
Keep `SKILL.md` itself between **80 and 250 lines** using this proven skeleton:
- **When to Use** (and explicit When NOT to Use / skip rule).
- **Workflow** (numbered, imperative steps with concrete commands/artifacts).
- **Hard Rules** (non-negotiable guardrails that prevent shortcuts).
- **Anti-Patterns / Anti-Rationalization** (common excuses and failure modes).
- **Done Definition** (verifiable checkbox exit criteria).
- **Short Example** (1 concrete, compact illustration).

Move bulky checklists, lookup tables, or templates into `references/*.md`, and deterministic parsing/validation helpers into `scripts/` (using only free standard tools). Reference them explicitly from `SKILL.md`.

### Step 3: Keep It Tool-Agnostic & Original
- Never hardcode vendor-specific slash commands, proprietary hook daemons, or paid API requirements.
- Write original, direct imperative prose ("Run X and verify Y")—explain *why* a rule matters only when it prevents rationalization.
- Strip user-specific repo paths, names, or secrets so the skill is cleanly portable.

### Step 4: Run an A/B Baseline Evaluation
Before shipping a skill, prove it actually helps:
1. Draft **3–5 realistic test prompts** (including at least 1 edge case).
2. Define **3–5 objective pass/fail assertions** per prompt (e.g., "cites file:line", "runs test after final edit", "touches only scoped files").
3. Compare a **baseline run** (without the skill) against a **with-skill run** on the same prompts.
4. Inspect every failure or bloat point: tighten vague instructions, delete rules the model already follows naturally, and re-test.

### Step 5: Audit Trigger Precision
Test the `description:` against:
- **5 should-trigger queries**: realistic phrasings where the skill must activate.
- **5 near-miss negative queries**: adjacent topics where the skill must *not* activate.
Refine the one-line description until both sets separate cleanly.

## Hard Rules

- **Process, not essays**: Every paragraph must change what the agent *does*; delete motivational fluff.
- **One skill, one clear job**: Merge overlapping micro-skills; split sprawling 800-line manuals into `SKILL.md` + `references/`.
- **Frontmatter hygiene**: Keep only `name:` and `description:` (single-line, <= 200 chars, starts with `Use when ...`).
- **Verify scripts**: Any helper script in `scripts/` must run cleanly with free local runtimes and be tested before shipping.

## Anti-Patterns

- Copying a 500-line README into `SKILL.md` with no exit criteria or verification steps.
- Writing overly broad descriptions ("Use for any coding task") that cause false triggers on every prompt.
- Shipping a skill without testing whether it improves on the baseline model.

## Done Definition

- [ ] Frontmatter has only `name:` and one-line `description:` (`Use when ...`, <= 200 chars).
- [ ] `SKILL.md` is 80–250 lines, imperative, tool-agnostic, and free of user-specific secrets/paths.
- [ ] Heavy reference material lives in `references/` and any `scripts/` helper was executed and verified.
- [ ] Evaluated against baseline on realistic prompts + positive/negative trigger checks.

## Short Example

- **Weak description:** `Helps with debugging code.` (too vague, weak trigger signal)
- **Strong description:** `Use when diagnosing bugs, crashes, flaky tests, or unexpected runtime behavior so root causes are proven with evidence before applying fixes.`

---
*Inspired by anthropics/skills (skill-creator) and obra/superpowers (writing-skills).*
