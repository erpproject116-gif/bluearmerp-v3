# Report pages fix — changelog

Date: 11 Dec 2026  
Branch: `uiux/report-pages-fix`

## What changed
Simple view is one switch in Customize Home, default off. Off keeps today's Run button, filters, and layout. On shows a short answer and a KPI row on the report screens in this change. The answer uses numbers the page already loaded. No new API, permission, or route.

## Screens
- RP2: 10 money statements.
- RP3: 22 aging, book, and status screens.
- RP4: 34 stock, sales, purchase, CRM, production, and service screens. Commit `63f8ce13`.
- RP5: 21 hubs, HR and government reports, dashboards, print pages, the report catalog, and saved views.

Government generators still say they need a backend and stay disabled. Saved views have no share, pin, or schedule control. Print answers are marked `no-print`.

## Left
- Playwright nav baseline, API baseline, before screenshots, and after screenshots. Local sign-in is still blocked (see `docs/uiux/reports/BLOCKERS.md` B-RP0-1). No snapshots were faked.
- `npm run test:unit` still fails the pre-existing poller assertion in `requestWaste.guard.test.ts` (B-RP0-3). That file was not edited.
- `api/internal/modules/helpassistant/corpus/help_chunks.json` is still dirty and outside this change (B-RP0-4). The scope guard fails until it is set aside.
- Migration 354 was not applied to a local database.
- No pull request and no deploy.
