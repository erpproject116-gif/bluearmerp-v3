# Tasks — report pages fix

<!-- nav-keep-as-is -->

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.
Every task: **do not modify sidebar/header/nav components**; edit only files in `docs/uiux/reports/handoff/report-pages-fix/ALLOWLIST.md`; finish with `check-nav-unchanged` + `check-report-scope`.

## RP0 Preflight
- [ ] 0.0 Copy package files into the repo: `docs/uiux/reports/handoff/report-pages-fix/rules/*.mdc` → `.cursor/rules/`; `docs/uiux/reports/handoff/report-pages-fix/check-nav-unchanged.mjs` and `docs/uiux/reports/handoff/report-pages-fix/check-report-scope.mjs` → `web/scripts/`; `docs/uiux/reports/handoff/report-pages-fix/openspec/changes/report-pages-fix/` → `openspec/changes/report-pages-fix/`
- [ ] 0.1 Re-check latest `origin/main` vs cdd8234f for shell/report paths; record in `docs/uiux/reports/PREFLIGHT.md`
- [ ] 0.2 Confirm every allowlisted path exists
- [ ] 0.3 Add `web/scripts/check-nav-unchanged.mjs`, `docs/uiux/reports/handoff/report-pages-fix/check-report-scope.mjs`, two package.json scripts
- [ ] 0.4 Nav screenshot baseline `web/e2e/uiux/p02-nav-baseline.spec.ts` per `docs/uiux/reports/handoff/report-pages-fix/reference/NAV-BASELINE.md` (P02 has not been done; RP0 creates it) (aside + header, 1440/1100/390, drawer open/closed, `maxDiffPixels: 0`)
- [ ] 0.5 API-call baseline for all 87 report routes; before screenshots

## RP1 Shared parts
- [ ] 1.1 `shared/reports/bi/*` parts + `drillLinks.ts`; reuse master switch `web/src/shared/uiMode.ts` (no `reportMode.ts`)
- [ ] 1.2a Master switch control `web/src/modules/dashboard/SimpleViewMasterSwitch.tsx` + one line in `HomeCustomizePanel.tsx` (P02 has not been done — RP1 creates it)
- [ ] 1.2b Test: switch OFF (default) → report renders exactly as today; switch ON → Simple layout; same API calls in both
- [ ] 1.2 `reports.css` scoped under `.rpt-root`
- [ ] 1.3 Opt-in props on shared report/chart files; non-report caller tests

## Master switch backend (part of RP1; allowlist §C3 only)
- [ ] B.1 Migration `api/migrations/354_user_simple_view_enabled.sql` (column default false, `set local lock_timeout`) + rollback `api/migrations/rollback/354_user_simple_view_enabled.down.sql`
- [ ] B.2 `api/internal/platform/uiprefs/` GET/PATCH `/users/me/ui-preferences`, self-only, strict body; tests
- [ ] B.3 One added line in `api/cmd/server/main.go` (protected group) + import
- [ ] B.4 `web/src/shared/uiMode.ts`: server wins on load, cache fallback, last-write-wins toggle, missing/error → OFF
- [ ] B.5 Acceptance B1–B8 and backend red-team (`docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md` §Backend)

## RP2 Money statements & insights (10 screens)
## RP3 Aging, books, receipt/payment status (22 screens)
## RP4 Stock, sales, purchase, CRM, production/service (34 screens)
## RP5 Hubs, HR/government, dashboards, print, saved views (21 screens) + final verification
- [ ] For each screen: convert, keep data + permissions, mobile 390 check, honest states
- [ ] Acceptance checks 1–6 and red-team list pass
- [ ] `docs/uiux/reports/CHANGELOG.md`
