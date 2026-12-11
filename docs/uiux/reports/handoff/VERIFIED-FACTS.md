# Verified facts (9 Dec 2026, Asia/Manila)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

All from code at laptop repo commit cdd8234f (read-only) and a local build of it; nothing here comes from the live app.

| Fact | Evidence |
|---|---|
| Stack: SolidJS + @solidjs/router 0.16, @tanstack/solid-query, Tailwind v4, Vite | `web/package.json` |
| 484 routes (app_static 311, redirect 51, page 40*, parametrized 48, public 14, platform 11, print 9) | `inventory.csv`; *40 the route extractor marks as redirects actually render a page |
| 239 tabs, 366 modals, 260 forms, 343 tables, 10 flows | `inventory.csv`, `INVENTORY-SUMMARY.md` |
| 31 modules; HR 32 header tabs, Stock 18 | `web/src/shell/modules.ts`, `navGroups.ts` |
| 2,098 raw buttons, 136 `fixed inset-0` overlays vs 37 Modal uses, 255 raw tables, 66 confirm(), 3,068 palette classes, 183 text sizes under 12px, 3 focus-visible vs 55 outline-none | `visual-reference/design-system/COMPONENT-INVENTORY.md` |
| 69 tables > 8 columns, 18 > 12 (Sales list 18) | `inventory.csv` column_count |
| 35 forms > 12 fields, 8 > 20 (Employee 39, POS settings 36, Item 29 in 7 tabs) | `inventory.csv` field_count; `before/modals/0208-…-add-product.png` |
| Outage screen shows developer text about CORS_ORIGIN | `web/src/shared/ProtectedRoute.tsx:55-59` |
| Empty grid copy "No rows yet. Press F2 to create one." | `web/src/shared/branding/uiCopyCatalog.ts:26` |
| Production sign-in broken since 7e3f5f34 (9 Dec 13:38): `X-Sample-View` sent by `web/src/shared/api.ts:228` but missing from `corsAllowedHeaders` in `api/internal/platform/config/cors.go` | preflight from the box at about 16:06 on 9 Dec still returned no Access-Control-Allow-Origin (`tools/recapture_live.py --check`) |
