# Phase 0 matrix (uiux/report-pages-finish @ 4809820e)

Branch: `uiux/report-pages-finish`. Scope check vs origin/main: OK (clean tree).

## Summary
| Metric | Count |
|--------|------:|
| modules files with `rpt-root` | 55 |
| already read `simpleReportsEnabled` | 55 |
| call `bindUiMode` in module file | 0 (layout/master-switch only) |
| `Show`/`fallback` dual layout | 18 |
| fetch-on-open / autoRun candidates | 17 |

## Mockups (B1)
- `docs/uiux/reports/handoff/visual-reference/after-html/screens.json` present.
- HTML mockup files themselves: **missing** (0 `.html` in after-html).
- Design docs present (`BI-AND-REPORTS.md`, etc.). Phase 2 uses design docs + finished BI/Insights screens; no fake screenshot baselines.

## Unit baseline
`uiMode.test.ts` + `parts.test.tsx`: 27 passed.

## Gaps for Phase 1
1. Add `ReportPagesGate` (bind + toggle).
2. Wire gate onto pages that only used `Show when={simpleReportsEnabled()}`.
3. Gate fetch-on-open on the plan’s 10 status pages when toggle OFF.
4. Drift guard test.
