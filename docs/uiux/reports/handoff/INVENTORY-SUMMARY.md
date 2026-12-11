# BluearmERP UI inventory — summary

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.


Source: local copy of `web/src` matching laptop repo commit cdd8234f (read-only source of truth). Generated 09 Dec 2026 16:07 (Asia/Manila).

## Counts by type

| Type | Count |
|---|---|
| route | 484 |
| modal | 366 |
| table | 343 |
| form | 260 |
| tab | 239 |
| flow | 10 |

Total rows: 1702

## Route kinds

| Kind | Count |
|---|---|
| app_static | 311 |
| redirect | 51 |
| parametrized | 48 |
| page | 40 |
| public | 14 |
| platform | 11 |
| print_or_doc | 9 |

## Before capture (rendered from code; live app unavailable on 9 Dec 2026)

| Desktop / mobile status | Routes |
|---|---|
| desktop:data mobile:data (rendered from code) | 423 |
| desktop:wireframe mobile:wireframe (rendered from code) | 33 |
| desktop:empty mobile:data (rendered from code) | 8 |
| desktop:empty mobile:empty (rendered from code) | 8 |
| desktop:data mobile:wireframe (rendered from code) | 7 |
| desktop:data mobile:empty (rendered from code) | 5 |

Modal/form screenshots: 142

## After-design coverage

- Routes with an individual after design: **98** (36 mockups A01–A36)
- Routes mapped to a template: **386**

  - T2: 127
  - T6: 57
  - redirect (no screen): 45
  - T7: 45
  - T9: 32
  - T1: 25
  - T10: 23
  - T3: 13
  - Onboarding plan: 13
  - T4: 6

## Counts by module

| Module | Routes | Tabs | Modals | Forms | Tables |
|---|---|---|---|---|---|
| inventory | 51 | 28 | 49 | 45 | 52 |
| finance | 80 | 15 | 40 | 36 | 52 |
| hr | 43 | 40 | 56 | 31 | 43 |
| sales | 30 | 19 | 26 | 16 | 27 |
| shared | 0 | 0 | 35 | 24 | 16 |
| purchase-request | 10 | 11 | 17 | 13 | 18 |
| sales-order | 21 | 3 | 6 | 6 | 13 |
| crm | 17 | 8 | 6 | 6 | 10 |
| operations | 9 | 8 | 13 | 7 | 5 |
| quotation | 13 | 1 | 11 | 8 | 9 |
| production | 14 | 7 | 2 | 5 | 10 |
| user-management | 10 | 0 | 14 | 6 | 8 |
| services | 14 | 8 | 4 | 1 | 6 |
| buying | 9 | 6 | 6 | 5 | 6 |
| manufacturing | 2 | 7 | 6 | 7 | 10 |
| purchases | 25 | 5 | 0 | 0 | 0 |
| pos | 3 | 2 | 17 | 2 | 5 |
| quality | 3 | 10 | 5 | 2 | 3 |
| comms | 4 | 4 | 9 | 3 | 2 |
| platform | 4 | 0 | 3 | 5 | 10 |
| purchase-order | 17 | 0 | 0 | 1 | 4 |
| cms | 6 | 4 | 5 | 3 | 3 |
| dashboard | 7 | 5 | 1 | 1 | 2 |
| platform-command | 15 | 0 | 0 | 0 | 0 |
| shipping | 0 | 0 | 7 | 3 | 4 |
| after-sales | 13 | 0 | 0 | 0 | 0 |
| booking | 5 | 4 | 2 | 1 | 1 |
| data-center | 2 | 3 | 3 | 1 | 2 |
| documentation | 5 | 5 | 0 | 0 | 0 |
| selling | 5 | 5 | 0 | 0 | 0 |
| sales_order | 0 | 10 | 0 | 0 | 0 |
| support | 2 | 1 | 2 | 3 | 1 |
| jobcosting | 0 | 0 | 4 | 1 | 4 |
| settings | 3 | 0 | 1 | 1 | 3 |
| portal | 0 | 0 | 1 | 2 | 5 |
| activity-logs | 2 | 0 | 2 | 1 | 2 |
| company-budget | 0 | 0 | 3 | 2 | 2 |
| wms | 0 | 3 | 2 | 1 | 1 |
| reports | 2 | 3 | 0 | 1 | 0 |
| sop | 3 | 2 | 0 | 0 | 1 |
| okr | 2 | 2 | 0 | 1 | 0 |
| purchase_order | 0 | 5 | 0 | 0 | 0 |
| fixedassets | 0 | 0 | 2 | 1 | 2 |
| shell | 0 | 0 | 3 | 2 | 0 |
| auth | 0 | 0 | 0 | 4 | 0 |
| migration | 0 | 0 | 1 | 2 | 1 |
| articles | 3 | 0 | 0 | 0 | 0 |
| public:articles | 3 | 0 | 0 | 0 | 0 |
| public:auth | 3 | 0 | 0 | 0 | 0 |
| setup | 2 | 0 | 0 | 0 | 0 |
| public:careers | 2 | 0 | 0 | 0 | 0 |
| public:demo | 2 | 0 | 0 | 0 | 0 |
| public:portal | 2 | 0 | 0 | 0 | 0 |
| purchase_request | 0 | 2 | 0 | 0 | 0 |
| data_center | 0 | 2 | 0 | 0 | 0 |
| baiko | 1 | 0 | 0 | 0 | 0 |
| copilot | 1 | 0 | 0 | 0 | 0 |
| expenses | 1 | 0 | 0 | 0 | 0 |
| fixed-assets | 1 | 0 | 0 | 0 | 0 |
| job-costing | 1 | 0 | 0 | 0 | 0 |
| onboarding | 1 | 0 | 0 | 0 | 0 |
| rfq | 1 | 0 | 0 | 0 | 0 |
| thank-you-activated | 1 | 0 | 0 | 0 | 0 |
| public:apply | 1 | 0 | 0 | 0 | 0 |
| public:forgot-password | 1 | 0 | 0 | 0 | 0 |
| public:payslip | 1 | 0 | 0 | 0 | 0 |
| public:pending-approval | 1 | 0 | 0 | 0 | 0 |
| public:signin | 1 | 0 | 0 | 0 | 0 |
| public:signup | 1 | 0 | 0 | 0 | 0 |
| public:trial | 1 | 0 | 0 | 0 | 0 |
| public:welcome | 1 | 0 | 0 | 0 | 0 |
| fixed_assets | 0 | 1 | 0 | 0 | 0 |
| demo | 0 | 0 | 1 | 0 | 0 |
| help-assistant | 0 | 0 | 1 | 0 | 0 |

## Issue codes

- UX-01 navigation overload · UX-02 dense table (>8 columns) · UX-03 long form (>12 fields) · UX-04 custom one-off overlay · UX-05 table has no phone card view · UX-06 flow position not shown · UX-07 technical error/permission copy

## v1.2 — Transactions (from code at cdd8234f)
`transactions.csv`: 94 transactions with TX-IDs. Per module: Sell 16, Counter (POS) 5, Buy 12, Stock 9, Make 5, Quality 3, Service 7, Projects 2, Money 11, Tax (BIR) 5, Fixed assets 3, People 10, CRM 3, Other 3.
Each row: lifecycle and where the status comes from, approval (platform/approval entities or module rules), posting effect (GL/stock code path), upstream/downstream documents, API actions, route IDs (all in this inventory), design ID, module hub, coverage, template, phase and evidence file paths.
Coverage: individual design 73 (77.7%), named template 20 (21.3%), gap 1 (1.1%: TX-012 customer debit note — no distinct document in code).
Flows: FL-11…FL-35 added (35 flows total); inventory is now 1,727 rows.
Corrections made while checking code: POS void needs `pos.checkout` write permission (no separate approval PIN found); POS shift close shows counted vs expected variance (`pos/ops.go`) but no separate over/short journal was found; overtime has no request document (computed from time records in `payroll_premiums.go`); loans and advances are `hr_worker_requests` kinds; 13th month and final pay run through `special_runs.go`.

## v1.3 — Dashboards, reports and insights (from code at cdd8234f)
`bi-reports.csv`: 99 BI routes (dashboards, reports, insights, ledgers, aging, status, print, saved views, hubs). Columns: route, module, family, BI template, metrics/columns, filters, drill targets, export/print, charts, Run Report button, API, design, coverage, phase, source files, old template.
- 5 are redirects (not screens): RT-0066, RT-0126, RT-0134, RT-0137, RT-0479.
- Of the 94 real screens: **90 have their own after design** (84 from v1.3 A29/A30/A68–A90, 6 from earlier designs: A01, A37, A19/A65, A42), **4 use a named BI template** (RT-0118 BI-AN, RT-0399 BI-ST, RT-0406 BI-SN, RT-0407 BI-ST). No BI screen is left on plain T6.
- Code facts: 31 screens blank until "Run Report"; 44 have no export/print; 3 draw a chart; 37 link a row to another screen, none link a number to its documents.
- Families: status board 19, analysis 15, dashboard 12, ledger/book 11, snapshot 9, printable 8, hub 8, statement 5, aging 5, government 1, saved views 1, redirect 5.
- inventory.csv: after_design updated on 90 route rows; template set to the BI variant on 4 and to `redirect (no screen)` on the 5 BI redirects (old template kept in notes). Route coverage now: 228 real screens with an own design (was 162), 0 on plain T6 (was 55), 4 on a BI-* template, 189 on other templates (T1 7, T2 83, T3 10, T4 2, T7 45, T9 22, T10 20), 50 redirects, 13 onboarding plan = 484.
