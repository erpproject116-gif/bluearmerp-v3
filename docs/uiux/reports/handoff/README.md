# BluearmERP "Simple mode" — Cursor handoff (v1.3, 9–10 Dec 2026)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `visual-reference/design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.


## What is in here
| Path | What |
|---|---|
| `CURSOR-MASTER-PROMPT.md` | Paste first into Cursor (Agent mode) |
| `.cursor/rules/bluearm-uiux-simplify.mdc` | Copy into the repo's `.cursor/rules/`; forbids one-off styles |
| `phases/P00…P19` (P15 runs last) | One phase at a time, each with inventory IDs, files, tests and a Stop-and-verify gate |
| `scope/Pxx-scope.csv` | Every inventory row assigned to exactly one phase (`ONB` = handled by the demo-onboarding plan) |
| `inventory.csv`, `INVENTORY-SUMMARY.md` | 1,727 rows: 484 routes, 239 tabs, 366 modals, 260 forms, 343 tables, 35 flows |
| `transactions.csv`, `scope/transactions-by-phase.csv` | v1.2: 94 transactions (TX-001…TX-094) across 14 module groups with lifecycle, approval, posting effect, upstream/downstream, API actions, route IDs, design, hub, phase and code evidence |
| `bi-reports.csv` | v1.3: 99 dashboard/report/insight/print routes with family, BI template, metrics/columns, filters, drill targets, export/print, charts, Run Report flag, API, design, coverage, phase and source files |
| `UX-REVIEW.md` | Top 5 problems with evidence, findings per area, nav map, rollout |
| `visual-reference/` | 90 after mockups v1.3 (PNG 1440 + 390, HTML), 180 before/after side-by-sides, BI contact sheets (`module-sheets/bi-*.png`, `bi-components.png`), `module-sheets/` (one contact sheet per module + phones + Guided-transaction anatomy), design system (tokens, ui.css, gallery, docs, glossary, contrast) |
| `visual-reference/design-system/icons/` | v1.1 icon system: 66-icon Lucide subset (`icons.generated.ts`, `sprite.svg`, `registry.json`, `ICON-REGISTRY.md`), 13 line illustrations, Solid `Icon.tsx` + test, `build_icons.py`, `LICENSE-LUCIDE.txt` |
| `visual-reference/design-system/icons-motion.html`, `png/motion/` | Icon, motion (Replay demos), empty-state, chart, toast, skeleton and focus gallery; frame strips + GIFs per animation; reduced-motion snapshot |
| `visual-reference/design-system/ICONS-AND-MOTION.md`, `CHARTS.md`, `BENCHMARK.md` | Icon + motion rules, chart style + chart.js theme, benchmark vs Zoho/Odoo/Fiori/Redwood/Sprout with sources |
| `visual-reference/design-system/BI-AND-REPORTS.md`, `bi-gallery.html`, `png/bi/` | v1.3 BI spec: components, BI template variants, chart rules, states, export/print/BIR, phone patterns, design map |
| `tools/` | `check-ui-rules.mjs`, `mockup-compare.mjs`, `check_coverage.py`, `recapture_live.py` |
| `recovery/R1…R7` | Prompts for when something goes wrong |

## What changed on 10 Dec 2026 20:13 — server-side storage for the master switch
- Owner [pt555u] answered "Yes": the switch stays in the **Customize Home** panel, and it **follows the user across devices**.
- Storage: new column `public.users.simple_view_enabled boolean not null default false` via new migration `api/migrations/354_user_simple_view_enabled.sql` (manual rollback `api/migrations/rollback/354_user_simple_view_enabled.down.sql`). New self-only `GET/PATCH /api/v1/users/me/ui-preferences` in new `api/internal/platform/uiprefs/`, registered with one added line in `api/cmd/server/main.go` (protected group).
- Web `web/src/shared/uiMode.ts`: server wins on load; localStorage (tenant+user key) is only a cache/offline fallback; last write wins on toggle; missing/error → OFF.
- Allowlist: new **§C3 Master switch backend** (narrow exception to §E `api/**`). `check-report-scope.mjs` now knows `backend_new` and checks that `main.go` only gains the registration line + import; it also sees untracked new files. Re-tested in a throwaway repo.
- Acceptance B1–B8 and backend red-team added to `master-switch/MASTER-SWITCH.md` and the report-pages acceptance doc; OpenSpec spec has a new requirement "Server-side per-user storage".
- Checked against the box copy of cdd8234f (laptop offline). Docs/rules/prompts only; no renders.

## What changed on 10 Dec 2026 evening — master switch for Simple view, default OFF
- Owner [pt554u]: "We should have a master switch to enable simple view, do not set simple view by default."
- One app-wide switch "Enable Simple view". **Default OFF** for every user, including new users and the demo persona; OFF = Full view = today's screens. Per-page Simple/Full toggles are **removed**.
- Placement: content-area **Customize Home** panel (Home `/app/dashboard` → Customize; `web/src/modules/dashboard/HomeCustomizePanel.tsx`, one-line addition). There is no per-user preferences page in code; the sidebar account menu is protected.
- Stored per user in browser localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` (same pattern as `OnboardingProminentPanel.tsx`). No new DB table; syncing across devices would need a backend change (open question).
- New spec `master-switch/MASTER-SWITCH.md` (placement, storage, checks M1–M6, red-team). Banner added to all docs, rules and prompts. New acceptance check "master switch OFF = today" and red-team items "Simple leaking into Full", "second mode store", "default ON by accident".
- Laptop check (read-only): main is still **cdd8234f** locally and on origin; working tree clean. Allowlisted and protected files unchanged.

## What changed on 10 Dec 2026 (keep the existing nav; report pages first)
- Owner decision: keep the existing sidebar and header nav designs. Every doc, rule and phase prompt now says **do not modify sidebar/header/nav components** and redesign only the content area. Where a design image shows a new nav, the code keeps the existing one. What the nav looks like today: `visual-reference/EXISTING-NAV-KEEP-AS-IS.md`.
- P02 no longer builds a new shell: it adds the nav guard + screenshot baseline and the Simple/Full plumbing (switch inside page content). Approvals inbox moved to P03.
- New `report-pages-fix/` (OpenSpec change + RP0–RP5 prompts + exact file allowlist + acceptance and red-team checks) and `tools/check-nav-unchanged.mjs`, `tools/check-report-scope.mjs`.
- Saved views corrected: private per user in code; share/pin/schedule are proposals.
- Images were NOT re-rendered (owner: "no need to redo it"); some still show the old proposed nav — ignore that part.

## What changed in v1.3 (dashboards, reports, insights)
- Owner asked about the design system, icons and UI/UX of the BI, report and Financial Insights pages. v1.3 reads every BI route's code (`bi-reports.csv`, 99 routes: 94 screens + 5 redirects).
- New mockups **A68–A90** (Financial Insights, balance sheet, cash flow, general ledger with drill-down, trial balance, AR/AP aging, budget vs actual, customer/supplier book, receipt/payment status, stock status + ageing, stock ledger + serial/lot, SO + shipments, PO, CRM conversion, people + government reports, production/service, OKR, operations, platform analytics, portal, printable layout, saved views) and **A29 redone** as a "What do you want to know?" hub grouped by question.
- Coverage of the 94 BI screens: **90 own design**, **4 named BI template** (no BI screen on plain T6). Variants: BI-H, BI-D, BI-FS, BI-LG, BI-AG, BI-SN, BI-ST, BI-AN, BI-GOV, BI-PR, BI-SV.
- **P01** item 11 adds the BI components; **P12** is now the reports hub + P&L; new **P19** builds every other dashboard and report (run after P18, before P15). Each phase file lists its BI routes with today's filters, export and Run Report flag.
- `tools/check_coverage.py --bi bi-reports.csv` checks every BI route. Icons: +16 `bi-*` (82). Motion: + count, plot, unfold.
- Honest gaps kept visible: government report generators need backend (A83 shows "Not yet available"); scheduled emailing of saved views is a proposal (no scheduler in code).

## What changed in v1.2 (every module, every transaction)
- Owner asked why the polished design looked POS-only. v1.2 covers **every transaction in every module** from code at cdd8234f: `transactions.csv` (94 TX-IDs: Sell 16, Counter 5, Buy 12, Stock 9, Make 5, Quality 3, Service 7, Projects 2, Money 11, Tax/BIR 5, Fixed assets 3, People 10, CRM 3, Other 3).
- New **Guided transaction** pattern (`design-system/GUIDED-TRANSACTION.md`, mockup A37): plain status, lifecycle steps, linked document chain, one next action, "what happens when you post", related docs, history. Components added to P01; approvals inbox + full module navigation added to P02.
- 31 new mockups: A37–A60 (quote, order + release, delivery, return + credit note, request to buy, RFQ compare, return to supplier, work order, recipe, service job, repair + warranty, booking, project costing, expense, fixed asset, payments in, payments out, month-end close, BIR forms, loans/advances/overtime, final pay + 13th month, CRM deal, quality check) and hubs A61 People, A62 CRM, A63 Sell, A64 Buy, A65 Stock, A66 Make, A67 Service (Money = A22, Reports = A29).
- New phases **P16** Make & quality, **P17** Service, repairs & bookings, **P18** Projects, fixed assets, close & BIR; run them after P14, then P15. Each phase file now lists its transactions.
- Coverage: 73 of 94 TX have an individual design (77.7%), 20 reuse a named template (21.3%), 1 gap (TX-012 customer debit note: no distinct document found in code; owner decides). `tools/check_coverage.py` now also checks `transactions.csv` (`--tx`, `--phases`, `--after`).

## What changed in v1.1 (polish pass)
- Icons everywhere through one `<Icon>` (no new npm package), key actions icon + word, status pills icon + word + tone.
- Ten named micro-interactions (draw, spin, pulse, nudge, lift, shake, float, press, toast, sweep), 150–500ms, transform/opacity only, user-triggered, static under reduced motion.
- Illustrated empty states with Taglish lines and one primary action; real charts on Home and Profit and loss; success toast; skeletons; focus rings.
- P01 now builds `Icon`, `motion.css`, `chartTheme.ts` and adds motion Playwright tests (reduced-motion snapshot, static end frame, no idle motion, duration range). The `.mdc` and `check-ui-rules.mjs` now block inline `<svg>`, other icon packages, `@keyframes` outside `web/src/ui/motion.css`, and raw durations/easings.

## How to use
1. Copy `.cursor/rules/bluearm-uiux-simplify.mdc` into the repo.
2. Paste `CURSOR-MASTER-PROMPT.md`, then `phases/P00-preflight.md`. Continue in order; one PR per phase; merge only after the gate.
3. After each phase, check `docs/uiux/coverage.csv`. P15 runs `tools/check_coverage.py` against `inventory.csv`, `transactions.csv` and `bi-reports.csv`.
4. Phase order: P00 → P14, then P16 → P17 → P18 → P19, then P15 last. **Report pages first?** Use `report-pages-fix/` (OpenSpec change + prompts RP0–RP5, file allowlist, red-team checks).
5. **Navigation is kept as-is** (owner, 10 Dec 2026): never modify the sidebar, header or header sub-nav; `tools/check-nav-unchanged.mjs` and the P02 nav baseline screenshots enforce it. Mockups that show a new nav are content-area references only.

## Important: "before" screenshots are rendered from code
The live app was unavailable on 9 Dec 2026, so every "before" image is labelled **"Rendered from code (live app unavailable on 9 Dec 2026)"**: a local build of commit cdd8234f with mocked API data. 40 routes that crashed with generic fixture data are labelled wireframes made from component code.

**Cause:** commit 7e3f5f34 (9 Dec, 13:38) made the web app send an `X-Sample-View` header on every API call (`web/src/shared/api.ts:228`), but `corsAllowedHeaders` in `api/internal/platform/config/cors.go` does not list it, so browsers block all signed-in API calls. **Fix:** add `"X-Sample-View"` to `corsAllowedHeaders`, add a preflight test, deploy.

**After the fix is deployed, re-run the before capture from the live app:**
```
export BLUEARM_DEMO_EMAIL=demo@demo.bluearm.local
export BLUEARM_DEMO_PASSWORD=...   # from the owner/vault; never write it to a file
python3 tools/recapture_live.py --check     # confirms CORS is fixed
python3 tools/recapture_live.py             # read-only: blocks every non-GET API call, opens New/Add forms, Esc, never saves
```
(The earlier diagnostic `work/login.py` on the box did the same sign-in once; `recapture_live.py` replaces it and takes the password only from an env var.)

## Related plans
- Sign-in, demo entry, role pick, dashboard first-run, trial signup/welcome and sample data: **demo-onboarding plan** (`demo-onboarding-audit/cursor-handoff/`). Run it first or in parallel; this plan does not change those screens (rows marked `ONB`).
- Security findings: `bluearmerp-security-audit/` (not repeated here). Note the demo account password from the old public bundle still worked on 9 Dec; rotate it.
