# Cursor prompts: demo seed and sample data
These are the seed-related phases from the full package in `../cursor-handoff/`. Paste `CURSOR-MASTER-PROMPT.md` first, then these, in order.
Each phase file has Confirm first, Tasks, Acceptance tests, Definition of done, Rollback, and Stop and verify.

| Order | File | What it does |
|---|---|---|
| 1 | `cursor-handoff/phases/P00-preflight.md` | Baseline tests, local DB, migrations dry-run, a map of today's seed tables |
| 2 | `cursor-handoff/phases/P01-safety-fixes.md` | No real-tenant fallbacks, a tenant-scoped base config, no default password, no outbound from demo |
| 3 | `cursor-handoff/phases/P03-sample-engine.md` | Batch registry, tagging, Load and Remove, `SMP-` numbers, permissions, audit, fingerprint and residue tests |
| 3b | `cursor-handoff/phases/P03B-sample-guard.md` | Central guard: two worlds, policies, link guard, toggle and banner, differential tests |
| 4 | `cursor-handoff/phases/P04-dataset-lite.md` | 3 months through the posting code; ledger, VAT, stock and date tests |
| 5 | `cursor-handoff/phases/P05-dataset-standard.md` | 12 months, POS, transfers, returns, approvals, payroll, 13th month; red flags and coverage |
| 6 | `cursor-handoff/phases/P06-trial.md` | Trial: start empty or with samples, Sample data page (Load and Remove) for trial and paid |
| 7 | `cursor-handoff/phases/P07-guest-demo.md` | Guest pool, Turnstile, rate limits, anonymous or server session, cleanup, convert |
| 8 | `cursor-handoff/phases/P10-final-verification.md` | Leakage, residue, abuse, timezone, VAT, payroll and ledger sweeps |

Data inputs: `DATASET-SPEC.md`, `coverage-matrix.csv`, `volumes.csv`, `story.json`, `master/`.
Rebuild them with `python3 gen_master.py && python3 gen_matrix.py` (deterministic, seed 20261209).
