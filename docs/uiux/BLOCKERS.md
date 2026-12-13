# Set 2 Simple Mode — blockers (branch `uiux/simple-mode-pixel`)

## B1 — System-state designs A33 / A34 / A35

**Status:** helpers only; not hooked into live permission / offline / first-use gates.

- Mockups: permission denied (A33), error/offline (A34), empty first-use (A35).
- Building blocks live in `web/src/modules/simple/SystemStates.tsx`.
- Wiring them into the real gates would require editing protected files (`web/src/shared/ModuleAccessGate.tsx` and/or shell), which violates **NAV LOCK**.
- **Owner decision needed** before content-only hooks can be placed without touching protected paths.

## B2 — Pixel / PNG compare

The docs zip used for this work contains **HTML mockups only** (`after-html/`). PNG `after/` and before/after sheets were not in that package. Visual acceptance used HTML structure + library components; `pixelmatch` PNG diff was not run (no PNG source, no new npm deps).

## B3 — Report pages outside `ReportPageLayout`

`simpleReportsEnabled()` gates `simple` / `autoRun` / KPI slots in `web/src/shared/reports/ReportPageLayout.tsx`. Surfaces that build BI chrome outside that layout (e.g. some Financial Insights / Reports BI chrome) stay always-on until Set 1 wires them to the same signal.

## B4 — Depth of Simple views

Many document screens use additive Simple list/hub/stub layouts (`SimpleDocumentList`, `ModuleHub`, Guided stubs) rather than full pixel-perfect Guided Transaction for every TX. Full Mode remains intact in `SimpleGate` fallbacks. Further pixel polish can continue per phase without removing Full Mode.
