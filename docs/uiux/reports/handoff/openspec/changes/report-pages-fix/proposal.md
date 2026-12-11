# Report pages fix (keep the existing navigation)

**Change id:** `report-pages-fix` · **Owner decision (10 Dec 2026):** "we should retain the existing sidebar and header navs designs. let's get the report pages fix" · **Checked against code:** cdd8234f (box copy; re-check in RP0)

<!-- nav-keep-as-is -->
> **Do not modify sidebar/header/nav components.** The sidebar, header, feature tabs, module sub-navs and FloorBottomNav stay exactly as they are. Only the content area inside `<main>` changes.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.

## Why
87 report screens (finance statements, aging, books, status boards, stock, sales, purchase, CRM, HR, dashboards, print, saved views, hubs) mostly open on an empty "Run report" screen with a long filter form and a wide table. Owners want the answer first: one number, a short sentence, and the table, with easy drill-down — without losing anything accountants use today.

## What changes
- New shared report parts in `web/src/shared/reports/bi/` and scoped CSS `web/src/shared/reports/reports.css` (`.rpt-root`, `rpt-` classes).
- Reports follow the ONE **master switch "Enable Simple view"** (owner, 10 Dec 2026), in the content-area **Customize Home** panel. **Default OFF for every user** (incl. new users and the demo persona): OFF = today's report. ON = Simple view, answer first. **No per-page Simple/Full switch.** The choice is saved per user on the server (owner [pt555u]: follows the user across devices) — new column `public.users.simple_view_enabled` (default false) and self-only `GET/PATCH /api/v1/users/me/ui-preferences`; localStorage is only a cache (allowlist §C3).
- Each report screen in `docs/uiux/reports/handoff/report-pages-fix/report-routes.csv` converted to the new parts, presentation only.
- Drill-downs on numbers, shown only when the user may open the target.
- Guards: `docs/uiux/reports/handoff/report-pages-fix/check-nav-unchanged.mjs`, `docs/uiux/reports/handoff/report-pages-fix/check-report-scope.mjs`, nav screenshot baseline, API-call baseline.

## What does NOT change
- Sidebar, header, header feature tabs, module sub-navs, FloorBottomNav, routes, redirects, theme tokens.
- API endpoints, queries, permission codes, module access, export endpoints, saved-view privacy.
- Government report generators stay "Not yet available"; scheduled email and saved-view share/pin stay proposals.

## Out of scope
Home dashboard, approvals inbox, home onboarding/updates, stock workspace hub, budget setup list/detail (data entry) — see ALLOWLIST §F.

## Done when
All acceptance checks in `docs/uiux/reports/handoff/report-pages-fix/ACCEPTANCE-AND-RED-TEAM.md` pass for all 87 screens and the red-team list is clear.
