# baiko-learning — delta (Phase 2)

## ADDED Requirements
The Phase 2 requirements in `baiko-agent-plan/openspec/changes/baiko-agent-v2/specs/baiko-learning/spec.md` and LEARNING-PLAN.md apply, plus:

### Requirement: Learning never changes limits or safety
Learning code SHALL have no write path to budgets, limits, model choice rules, masking or other safety settings.

### Requirement: Company data stays in the company
Company glossaries, memory items and eval cases SHALL never be used for another company.

### Requirement: Live evals inside a budget
Nightly sample and weekly full live evals SHALL each have a token budget tracked separately from company budgets.
