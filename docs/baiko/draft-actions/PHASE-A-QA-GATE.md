# Phase A QA gate — baiko-draft-actions

Date: 17 Dec 2026 (Asia/Manila). Branch: `feat/baiko-draft-actions` (local only).

## Checks run
| Check | Result |
|---|---|
| `go test ./internal/modules/copilot/draftengine/` | pass |
| `go test ./internal/modules/copilot/` (subset with ask_test) | pass earlier in session |
| NAV LOCK | not touched (no shell/App edits) |
| Web unit test `ChoiceChips.test.ts` | added |
| Screenshots 390 px / desktop | **not run** — STOP A2 for John |
| Staging D12 / D10 re-run (A.12) | **not run** — needs deploy + `COPILOT_DRAFT_ENGINE=1` |

## New Go tests (package draftengine)
- Lexicon load + registry nouns
- GateIntent Phase A / B / negatives
- Registry Phase A complete + ValidateDraft
- Extract / parsers (John sentence, Manila dates)
- Resolvers (partner ambiguity, tenant scope, branch filter, price flags)
- Turns M1–M4 + expiry
- Approve re-checks + payroll refusal

## Behaviour behind flag
- `COPILOT_DRAFT_ENGINE` off (default): classic Baiko paths
- On: intent gate routes Phase A drafts; Phase B/C → not-supported-yet; no silent finance fallback
- **Ask pipeline (post A.11):** `ask_draft.go` extracts (heuristic), resolves partners/items via tenant search, asks clarify chips when ambiguous, or returns `open_*` ActionDraft when ready. Payroll/employee/POS refused before the gate.

## STOP A1–A3 notes
- STOP A1 (backend): routing + unit tests green
- STOP A2 (UI screenshots): pending John
- STOP A3 (commits): local commits A.1–A.11 on this branch; no push
