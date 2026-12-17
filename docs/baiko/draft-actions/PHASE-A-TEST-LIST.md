# A.10 — new tests list (baiko-draft-actions Phase A)

| Package / file | What it covers |
|---|---|
| `draftengine/lexicon_test.go` | Lexicon JSON loads; ≥3 nouns per Phase A type |
| `draftengine/intent_test.go` | Phase A phrases → draft; Phase B → unsupported; section-2 negatives; fake model tie-break |
| `draftengine/validate_test.go` | Registry complete; qty/partner/module/fiscal |
| `draftengine/extract_test.go` | John sentence; Manila dates; money/qty; disagreement ask |
| `draftengine/resolve_test.go` | SM ambiguity; tenant scope; branch filter; price flags |
| `draftengine/turns_test.go` | M1–M4 + expiry rebuild |
| `draftengine/approve_test.go` | Approve re-checks; payroll refusal |
| `copilot/ask_test.go` | No silent `get_financial_health` fallback |
| `baikoeval/render_test.go` | D12 fake Run IDs |
| `web/.../ChoiceChips.test.ts` | Rich choice shape |
