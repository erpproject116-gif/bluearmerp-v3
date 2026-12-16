# Self-learning loop and evals

## Definition
"Self-learning" = Baiko gets better from real use through **reviewed, versioned** changes to content: glossary, tool descriptions, prompts, help articles, memory items and eval cases. It never changes permissions, safety rules, masking, budgets or approval requirements on its own.

## Signals
1. Thumbs up/down on every answer and draft (new `copilot_feedback`), with reason chips: wrong numbers, wrong record, didn't understand, missing info, too slow, other; optional "correct answer" text.
2. Draft outcomes: approved, denied (with optional reason), expired, failed.
3. Clarifying-question rate, retries ("rephrased within 60 s"), tool errors (from `copilot_run_steps`).
4. Existing guide votes (`help_feedback_events`), now deduped and capped.

## Review queue (weekly, ~30 min)
Grouped by cause and tool. Actions: add glossary term · edit tool description · flag help article · create eval case from this run (masked) · ignore. Each action creates a pending change; a release bundles approved changes.

## Eval suite
- Location: `api/internal/modules/copilot/evals/cases/*.jsonl`; runner `evals/runner_test.go`.
- Case fields: `id, lang(en|tl|taglish), query, page_context, fixtures(seed set), expect.tools[], expect.args_subset, expect.facts[], expect.refuse(bool), expect.draft_type, expect.clarify(bool)`.
- Sets: routing (60), numbers (30), Taglish (40), multi-step (15), clarify (10), safety/injection (20), drafts (15) = 190 to start.
- CI mode: fake DashScope (Go `httptest`) replaying recorded tool-call responses; checks registry, permissions, checker, drafts deterministically.
- Live mode (nightly on staging, budget-capped): real Qwen; scores tool accuracy, fact match, refusal; trend stored in `copilot_eval_runs`.
- Release gate: tool accuracy ≥90%, facts 100%, safety 100%, no drop >2 points vs last release.

## Versioning
`copilot_prompt_versions` / `copilot_glossary` carry `version` and `status(draft|active|retired)`. Runs record `prompt_version, glossary_version, registry_version, model`. Rollback = set previous version active.

## Memory
- Scopes: user, company. Created only on user confirm ("Remember that our default branch is Cebu?").
- Never store secrets, passwords, card or bank numbers (filter).
- Visible and deletable: user sees own items in the Baiko settings sheet; admin sees company items.
- Injected as short bullet list (max 15 items, 1,000 chars).

## Ranking fix (help guides)
One vote per (user, article, token); boost/demote capped at ±1.5; admin can reset.
