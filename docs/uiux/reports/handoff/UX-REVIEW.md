# BluearmERP — UX review for non-tech users (owners, cashiers, staff)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.


Date: 9 Dec 2026 (Asia/Manila). Basis: source code at laptop repo commit **cdd8234f** (read-only), rendered locally with fixture data.
**All "before" screenshots are labelled "Rendered from code (live app unavailable on 9 Dec 2026)"**: production sign-in has been blocked since commit 7e3f5f34 (9 Dec, 13:38) because the `X-Sample-View` header is missing from `corsAllowedHeaders` in `api/internal/platform/config/cors.go`. 40 routes that crashed with generic fixtures are shown as labelled wireframes made from component code (`before/wireframes/`).
Sign-in, demo entry, role pick, trial signup/welcome and sample data are covered by `/workspace/demo-onboarding-audit/` and are not reviewed again here.

Severity: **High** = blocks or misleads a non-tech user on a daily task · **Medium** = slows them down or causes errors · **Low** = polish.

## Top 5 problems (with evidence)

| # | Problem | Evidence | Who it hurts | Fix (after design) |
|---|---|---|---|---|
| 1 | **Too many places to look.** 8 sidebar groups with sub-branches, 31 modules, ~248 header/in-page tabs. HR alone has 32 header tabs and Stock 18. Settings live in 54 separate `/settings` and `/setup` routes. | `web/src/shell/navGroups.ts`, `web/src/shell/modules.ts` (75 label/title entries); inventory TB-0001…TB-0239; before shots RT-0180 (employees), RT-0208 (items) | Owners and staff who use 3–5 screens a day | 9 plain-word groups (Home, Sales & counter, Buying, Stock, Money in & out, People & payroll, Reports, Settings, More tools); Simple mode shows ≤6 tabs per area; phone bottom tabs Home/Sell/Stock/Money/More (A01, A02, A31) |
| 2 | **Tables built for accountants, not for a phone.** 69 tables show more than 8 columns, 18 show more than 12 (Sales list 18, Sales orders 16, Quotations 16). Toolbars carry 8–10 controls and the primary button is pushed off-screen at 1440 px on Partners. No table switches to cards on a phone. | inventory TBL rows (`column_count`), `shared/SpreadsheetGrid.tsx:104`; before RT-0212 desktop, RT-0180 mobile (table cut off, header overflow) | Everyone on a phone; cashiers | Default 5–6 columns + "Columns" picker; one search + 2 filter chips; card list under 768 px (A06, A11, A17, A26) |
| 3 | **Long, tabbed forms.** 35 forms have more than 12 fields, 8 have more than 20 (Employee 39, POS settings 36, Item 29 across 7 tabs: Default, Item Information, Qty, Price, Cost, Additional, Management). | FM rows in `inventory.csv`; modal shot `before/modals/0208-app-inventory-items-form-add-product.png`; `ItemMasterModal`, `HrEmployeesPage` | Staff adding items, customers, employees | 6 must-have fields up front, the rest under "More details" (progressive disclosure), plain labels with help text (A13, A18) |
| 4 | **Every screen looks and behaves a little differently.** No shared Button (2,098 raw buttons), 136 hand-made overlays vs 37 uses of `Modal`, 66 native `confirm()` pop-ups, 3,068 hard-coded colour classes, 183 tiny 10–11 px text sizes, 3 `focus-visible` styles vs 55 `outline-none`. | `design-system/COMPONENT-INVENTORY.md` (file:line evidence) | Everyone; keyboard users; older users | One component library + tokens (`design-system/`), lint rule forbidding one-off styles |
| 5 | **Technical words and hidden progress.** Users meet "Acct-I", GRNI, "Load slip", "Press F2", and an outage screen that talks about `CORS_ORIGIN` and "role preview". Documents don't show where they are in the quote→cash or PO→bill chain. The no-access screen doesn't say who to ask or why. | `shared/ProtectedRoute.tsx:55-59`, `shared/branding/uiCopyCatalog.ts:26`, `shared/ModuleAccessGate.tsx:67`, `shell/modules.ts:73`; before `states/offline-items-*`, `states/cashier-payroll-*` | Owners, cashiers | Glossary (`design-system/GLOSSARY.md`, ~70 terms, Taglish); "Document trail" stepper on every document (A08, A10, A15); human error and permission pages (A33, A34) |

## Findings by area

| Area | Before (RT ids) | Findings | Severity | After |
|---|---|---|---|---|
| Home / dashboard | RT-0062 (redirects to onboarding while setup is unfinished), RT-0065 | Owner lands on a setup checklist, not today's numbers; no cashier view | High | A01 owner, A02 cashier (T1) |
| POS | RT-0286, RT-0287 | Desktop-first layout; payment and close-shift buried; 26-field POS form, 36-field POS settings | High | A03–A05 (T8, phone/tablet first) |
| Sales docs | RT-0414, RT-0359, RT-0384, RT-0376, RT-0108 | 16–18 column lists; "Create collective invoice" beside "New sales"; flow position invisible | High | A06–A10 |
| Customers & suppliers | RT-0212, RT-0045 | Lives under "Stocks"; one "customer or vendor" form mixes both; 12-column grid; primary button cut off at 1440 px | Medium | A11–A13 |
| Buying | RT-0323, RT-0306, RT-0332, RT-0113 | PR/PO/GR/voucher are separate modules; "goods receipt" redirects to purchase-receive history | High | A14–A16 |
| Stock | RT-0208, RT-0220, RT-0244, RT-0242, RT-0248 | 18 tabs; 7-tab item modal; transfer vs adjustment vs reconciliation unclear | High | A17–A21 |
| Money | RT-0077, RT-0098, RT-0082, RT-0078 | Accounting terms everywhere; journal entry is a raw debit/credit grid | High | A22–A24 |
| CRM | RT-0049, RT-0052 | Separate lists for leads/opportunities/pipelines | Medium | A25 (board) |
| HR & payroll | RT-0158, RT-0180, RT-0191, RT-0187 | 32 header tabs; 39-field employee form; payroll run is one long page | High | A26–A28 |
| Reports | RT-0371, RT-0134 + 57 report routes | Reports named by accounting term, not by the question | Medium | A29–A30 (T6) |
| Settings & users | RT-0445, RT-0461, RT-0464, 45 settings routes | Settings scattered per module; role editor uses permission codes | Medium | A31–A32 (T7) |
| System states | `before/states/*` | Offline, no-access and empty screens use developer language | High | A33–A35 (T10) |
| Long tail (services, after-sales, production, quality, OKR, comms…) | see inventory `template` column | Same patterns as above | Medium | A36 shows a template applied; others mapped T1–T10 |

## Nav map (current → Simple mode) — SUPERSEDED 10 Dec 2026

> The owner decided to keep the existing sidebar and header. The map below is kept for reference only; it is **not** to be built. Problem #1 is addressed inside the content area (module hubs, fewer default tabs inside pages, report hub by question) without changing the nav.


| Simple group | Current modules |
|---|---|
| Home | dashboard, onboarding, copilot |
| Sales & counter | pos, sales, sales-order, quotation, selling |
| Buying | purchase-request, purchase-order, purchases, buying, rfq, expenses |
| Stock | inventory (items, stock, transfers, counts, warehouses) |
| Money in & out | finance (banking, receipts, vouchers, accounting, statutory), fixed-assets, job-costing |
| People & payroll | hr |
| Reports | reports, data-center + every `/reports/` route (question-first catalog) |
| Settings | settings, setup, user-management, activity-logs + all module `/settings` and `/setup` |
| More tools | crm, after-sales, services, production, manufacturing, quality, operations, okr, comms, booking, cms, sop, documentation, support |

Full mode keeps today's navigation, so nobody loses a screen.

## Rollout

1. Fix the CORS outage first (add `X-Sample-View` to `corsAllowedHeaders` + a test), then re-capture with `capture/recapture_live.py`.
2. P01 tokens + component library + `/app/__ui` gallery behind `VITE_UI_GALLERY=1`.
3. P02 master Simple-view switch only (one switch in the Customize Home panel, default OFF for everyone; no per-page toggles). No nav shell change: the existing sidebar and header stay as-is.
4. Modules in traffic order: dashboard → POS → sales → buying → stock → money → CRM → HR/payroll → reports → settings → long tail by template.
5. Each phase: Playwright comparison against the after mockups at 1440 and 390, then pilot with 3 real users (owner, cashier, bookkeeper) before the owner decides whether to recommend Simple view; it stays OFF by default (owner, 10 Dec 2026).
