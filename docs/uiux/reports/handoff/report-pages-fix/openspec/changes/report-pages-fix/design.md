# Design — report pages fix

<!-- nav-keep-as-is -->
> **Do not modify sidebar/header/nav components.** See `docs/uiux/reports/handoff/report-pages-fix/reference/EXISTING-NAV-KEEP-AS-IS.md` for what they look like today.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.

## Where the work happens
```
AppShell (unchanged)
├─ <aside> sidebar (unchanged)
└─ column
   ├─ <header> breadcrumb + h1 + tools (unchanged)
   ├─ HeaderFeatureTabs / module sub-nav (unchanged)
   └─ <main class="flex-1 p-4 sm:p-6">
      └─ ModuleAccessGate (unchanged)
         └─ <div class="rpt-root">            ← everything new lives here
            ├─ ReportHeader (h2, dates, saved views, Export/Print — no mode toggle)
            ├─ KPI row / answer sentence (only when master switch ON)
            ├─ ReportFilterBar (Full shows all existing filters)
            └─ StatementTable | AgingBar+table | StatusBoard | ledger table | charts
```

## Decisions
1. **No second `h1`.** The shell header already renders the page title; `ReportHeader` uses `h2`.
2. **One master switch, default OFF (owner, 10 Dec 2026).** "Enable Simple view" lives in the **Customize Home** panel on Home `/app/dashboard` (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, one-line addition of `<SimpleViewMasterSwitch />`). Saved per user **on the server** (owner [pt555u], 10 Dec 2026: follows the user across devices): column `public.users.simple_view_enabled boolean not null default false` (migration `354_user_simple_view_enabled.sql`), self-only `GET/PATCH /api/v1/users/me/ui-preferences` (new package `api/internal/platform/uiprefs/`, one added registration line in `api/cmd/server/main.go`). localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load; last write wins on toggle; missing/error = OFF. No per-page toggles; no `reportMode.ts`; no new DB table. Reports read `simpleViewEnabled()` from `web/src/shared/uiMode.ts`. See `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.
3. **Presentation only.** Pages keep their fetch functions, query params, permission checks and export calls. New parts take already-fetched data as props.
4. **Shared files are opt-in.** `ReportPageLayout`, `ReportTableStates`, `ReportDatePresets`, `ReportDateRangePicker`, `BiChart` get optional props only; defaults render identically for non-report callers.
5. **Drill-down gate.** `canDrill(me, href) = hasPermission(me, permissionCodeForHref(href), "read")` (`shared/permissionCodes.ts:299`, `shared/auth-context.tsx:323`). False → plain text.
6. **CSS isolation.** Only `reports.css`, every rule under `.rpt-root`, `rpt-` prefix, existing tokens (`brand-50` #ecf3ff, `brand-600` #3c50e0, `stroke` #e2e8f0, `text-primary` #1c2434, `text-secondary` #5b6b7c). No token redefinition.
7. **Phones.** At <1024 px the existing drawer + header stay; wide tables scroll inside their own box; bottom padding for FloorBottomNav only inside `.rpt-root`.
8. **Export.** Through the existing `/bi/export/{reportKey}` proxy (`api/internal/modules/bi/routes.go:21`) or existing `downloadReportCsv` — no new data path.
9. **Saved views.** Private per user (`saved_views.go:46` filters `tenant_id` + `user_id`); no share/pin/schedule UI that pretends to work.

## Backend design (master switch storage)
- Column on `public.users` (one row per auth user + tenant, migration 110) — same pattern as `avatar_hidden_from_others` (migration 310).
- Self-only: ids only from `auth.FromContext`; strict JSON body (unknown fields → 400). The repo's RLS separates sample vs live data, not users; per-user isolation is the handler's `where id = $1 and tenant_id = $2`.
- Allowlist §C3 lists the exact backend files; §E `api/**` stays protected otherwise.

## Risks
Scope creep into shell/shared files; shared-component regressions; drill links leaking documents; auto-run firing heavier queries. Mitigations in `docs/uiux/reports/handoff/report-pages-fix/ACCEPTANCE-AND-RED-TEAM.md`.
