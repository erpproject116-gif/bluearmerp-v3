# P15 — Final coverage check against inventory.csv

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.


## Do
1. Run `python3 tools/check_coverage.py docs/uiux/coverage.csv inventory.csv --tx transactions.csv --phases phases --after visual-reference/after --bi bi-reports.csv` (copy from this pack). It fails if:
   - any inventory id is missing from coverage.csv, or has an empty `status`, or `status=n-a` without a reason in `notes`;
   - any route with `template` T1–T10 has status other than `done` / `full-mode-only` (with reason);
   - any A01–A90 mockup has no Simple-mode screenshot baseline in `web/e2e/uiux/__screenshots__/`;
   - (v1.2) any TX-ID in `transactions.csv` is missing from coverage.csv or has no status; any `individual` TX whose design ID has no after PNG in `visual-reference/after/`; any `template` TX without a template code; any TX whose phase has no phase file; any TX whose `route_ids` are not in `inventory.csv`; the `gap` TX (TX-012 debit note) must be `n-a` with the owner's decision in `notes`.
   - (v1.3) any route in `bi-reports.csv` missing from inventory.csv, with a template that is not a named BI variant (BI-H, BI-D, BI-FS, BI-LG, BI-AG, BI-SN, BI-ST, BI-AN, BI-GOV, BI-PR, BI-SV, redirect), an `individual` design with no after PNG, or a `template` row that does not name its variant; if coverage.csv has the optional columns `run_report_removed`, `drill`, `header`, `states`, a `done` BI route must have each set to yes or n-a. Routes on a `BI-*` template count like T1–T10 (must be `done` or `full-mode-only`).
   - scope files overlap or miss rows (each id in exactly one `scope/*.csv`).
2. Run the rule checker on the whole of `web/src/ui/` and every file touched in P03–P14: zero violations.
3. Full route smoke in both modes. Accessibility spot check (keyboard only) on A01, A03, A07, A18, A23.
4. Re-capture live "before/after" once the CORS fix is deployed: `python3 tools/recapture_live.py --check`, then without `--check` (see README). Compare with the from-code befores.
5. Write `docs/uiux/RELEASE-NOTES.md` in plain words (Taglish help lines reviewed by the owner).

6. <!-- nav-final-check --> **Nav unchanged, whole plan:** `node scripts/check-nav-unchanged.mjs <commit before P01>` passes and `npx playwright test e2e/uiux/p02-nav-baseline.spec.ts` matches the P00 baseline with 0 different pixels. Any diff in sidebar/header/nav = revert, not re-baseline (re-baselining needs the owner's written OK).
7. <!-- master-off-final --> **Master switch OFF = today, whole plan:** with the master switch OFF (default for every user, incl. new users and the demo persona), every screen matches its "before" screenshot content (`maxDiffPixels: 0` apart from data differences listed in BASELINE.md); no Simple-only element and no per-page Simple/Full toggle is present; API calls and permissions identical OFF vs ON. The master switch sits in the Customize Home panel and `HomeCustomizePanel.tsx` differs by one line + import only. Checks M1–M6: `master-switch/MASTER-SWITCH.md`.

## Stop and verify
Owner reviews coverage report. **Decided 10 Dec 2026: Simple view is never the default.** It is OFF for every user until that user turns on the master switch (Customize Home panel).
