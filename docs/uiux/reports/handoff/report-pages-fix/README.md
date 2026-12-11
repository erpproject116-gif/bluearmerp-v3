# Report pages fix — start here (keep the existing nav)

<!-- nav-keep-as-is -->
> **Do not modify sidebar/header/nav components.** Owner decision, 10 Dec 2026: "we should retain the existing sidebar and header navs designs. let's get the report pages fix". The design images in this pack sometimes show a new nav — ignore it; the code keeps the existing sidebar and header. Only the content inside `<main>` → `<ModuleAccessGate>` changes.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.

## What's here
| File | Use |
|---|---|
| `docs/uiux/reports/handoff/report-pages-fix/START-HERE.md` | **start here**: plain-English Windows/PowerShell steps — get the code, copy this folder into the repo, branch, start the local app, paste each prompt into Cursor Agent mode, merge checklist |
| `docs/uiux/reports/handoff/report-pages-fix/ALLOWLIST.md` / `docs/uiux/reports/handoff/report-pages-fix/allowlist.json` | the exact files you may edit (§A report pages, §B shared report/chart parts — opt-in only, §C new files), read-only (§D) and protected (§E) |
| `docs/uiux/reports/handoff/report-pages-fix/report-routes.csv` | the 87 report screens, which prompt handles each, design ID, editable files |
| `docs/uiux/reports/handoff/report-pages-fix/openspec/changes/report-pages-fix/` | proposal, design, tasks, `specs/reports/spec.md` — RP0 copies it to the repo's `openspec/changes/report-pages-fix/` |
| `prompts/RP0.md … RP5.md` | run in order in Cursor Agent mode, one PR each |
| `docs/uiux/reports/handoff/report-pages-fix/ACCEPTANCE-AND-RED-TEAM.md` | checks every prompt must pass |
| `docs/uiux/reports/handoff/report-pages-fix/check-nav-unchanged.mjs`, `docs/uiux/reports/handoff/report-pages-fix/check-report-scope.mjs` | guards at this package root (not in a `tools/` folder); RP0 copies them into `web/scripts/` |
| `docs/uiux/reports/handoff/report-pages-fix/rules/*.mdc` | copy into the repo's `.cursor/rules/` |
| `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md` | the ONE master Simple-view switch: where it lives (Customize Home panel), how it is stored (per user on the server: `public.users.simple_view_enabled` + self-only GET/PATCH, localStorage as cache), default OFF, checks M1–M6 and B1–B8, red-team |
| `docs/uiux/reports/handoff/report-pages-fix/reference/` | `docs/uiux/reports/handoff/report-pages-fix/reference/EXISTING-NAV-KEEP-AS-IS.md` (what the nav looks like today), `docs/uiux/reports/handoff/report-pages-fix/reference/BI-AND-REPORTS.md`, `docs/uiux/reports/handoff/report-pages-fix/reference/GUIDED-TRANSACTION.md`, `docs/uiux/reports/handoff/report-pages-fix/reference/NAV-BASELINE.md` (the sidebar + header screenshot baseline that RP0 creates), `docs/uiux/reports/handoff/report-pages-fix/reference/bi-reports.csv` |

## Where this folder goes
Copy the **whole** handoff folder into the repo at `docs/uiux/reports/handoff/`. This package is then at `docs/uiux/reports/handoff/report-pages-fix/`. Every path in RP0–RP5 and START-HERE is written from the repo root, e.g. `docs/uiux/reports/handoff/report-pages-fix/prompts/RP0.md`.

## Order
**Read `docs/uiux/reports/handoff/report-pages-fix/START-HERE.md` first.**  
RP0 preflight (first copies `docs/uiux/reports/handoff/report-pages-fix/rules/*.mdc` → `.cursor/rules/`, the guards → `web/scripts/`, and the OpenSpec change → `openspec/changes/`; then latest code, baselines, guards) → RP1 shared parts + master switch (web + backend) → RP2 money statements (10) → RP3 aging/books/status (22) → RP4 stock/sales/purchase/CRM/production (34) → RP5 hubs/HR/dashboards/print/saved views (21) + final verification.

## Branch
One branch name for all prompts: `uiux/report-pages-fix`. One PR per prompt; after each merge, recreate the branch from updated `main`.

## Honesty rules
Government generators stay "Not yet available". Scheduled email and saved-view share/pin are proposals (code has private per-user views only). No real customer data. Re-check the latest code before saying anything exists. Checked against cdd8234f (box copy); the owner's laptop was offline on 10 Dec 2026, so RP0 re-checks.
