# Icon registry (Lucide subset, ISC)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.


| Name | Lucide icon | Group | Label (EN) | Taglish helper |
|---|---|---|---|---|
| `mod-home` | `house` | module | Home | Bahay / simula |
| `mod-sell` | `receipt-text` | module | Sales & counter | Benta |
| `mod-pos` | `store` | module | Counter (POS) | Kahera |
| `mod-buy` | `shopping-cart` | module | Buying | Pamimili |
| `mod-stock` | `package` | module | Stock | Paninda / stock |
| `mod-money` | `wallet` | module | Money in & out | Pera |
| `mod-people` | `users` | module | People & payroll | Tauhan |
| `mod-payroll` | `banknote` | module | Pay employees | Sweldo |
| `mod-reports` | `chart-column` | module | Reports | Ulat |
| `mod-settings` | `settings` | module | Settings | Ayos |
| `mod-crm` | `handshake` | module | Leads & deals (CRM) | Kliyente |
| `mod-customers` | `contact` | module | Customers | Suki |
| `mod-suppliers` | `truck` | module | Suppliers | Supplier |
| `mod-bank` | `landmark` | module | Bank & cash | Bangko |
| `mod-production` | `factory` | module | Make products | Paggawa |
| `mod-service` | `wrench` | module | Repairs & service | Serbisyo |
| `mod-more` | `layout-grid` | module | More tools | Iba pa |
| `act-new` | `plus` | action | New / Add | Bago |
| `act-edit` | `pencil` | action | Edit | Baguhin |
| `act-save` | `check` | action | Save | I-save |
| `act-delete` | `trash-2` | action | Delete | Burahin |
| `act-print` | `printer` | action | Print | I-print |
| `act-export` | `download` | action | Export / download | I-download |
| `act-import` | `upload` | action | Import / upload | I-upload |
| `act-approve` | `badge-check` | action | Approve | Aprubahan |
| `act-send` | `send` | action | Send | Ipadala |
| `act-search` | `search` | action | Search | Hanapin |
| `act-filter` | `funnel` | action | Filter | Salain |
| `act-more` | `ellipsis` | action | More actions | Iba pa |
| `act-close` | `x` | action | Close | Isara |
| `act-back` | `arrow-left` | action | Back | Bumalik |
| `act-refresh` | `refresh-cw` | action | Sync / refresh | I-refresh |
| `act-columns` | `columns-3` | action | Columns | Mga column |
| `act-transfer` | `arrow-right-left` | action | Move stock | Ilipat |
| `act-undo` | `undo-2` | action | Undo | Ibalik |
| `act-view` | `eye` | action | View | Tingnan |
| `act-notify` | `bell` | action | Notifications | Abiso |
| `act-help` | `circle-help` | action | Help | Tulong |
| `act-menu` | `menu` | action | Menu | Menu |
| `act-calendar` | `calendar` | action | Pick a date | Petsa |
| `st-draft` | `pencil-line` | status | Draft | Draft pa |
| `st-pending` | `clock` | status | Waiting / pending | Naghihintay |
| `st-approved` | `circle-check` | status | Approved / done | Aprubado |
| `st-paid` | `hand-coins` | status | Paid | Bayad na |
| `st-partial` | `circle-dashed` | status | Partly paid / partly done | Kulang pa |
| `st-overdue` | `clock-alert` | status | Overdue / late | Lampas na |
| `st-void` | `ban` | status | Void / cancelled | Kanselado |
| `st-synced` | `cloud-check` | status | Synced | Naka-sync |
| `st-offline` | `cloud-off` | status | Offline | Walang internet |
| `ui-success` | `circle-check-big` | feedback | Success | Tapos na |
| `ui-warning` | `triangle-alert` | feedback | Warning | Babala |
| `ui-error` | `circle-alert` | feedback | Error | May mali |
| `ui-info` | `info` | feedback | Info | Paalala |
| `ui-lock` | `lock` | feedback | No access | Walang access |
| `ui-loading` | `loader-circle` | feedback | Loading | Naglo-load |
| `ui-sample` | `sparkles` | feedback | Sample data | Sample |
| `ui-chevron-down` | `chevron-down` | ui | Open list |  |
| `ui-chevron-left` | `chevron-left` | ui | Previous |  |
| `ui-chevron-right` | `chevron-right` | ui | Next |  |
| `ui-arrow-right` | `arrow-right` | ui | Go |  |
| `ui-document` | `file-text` | ui | Document |  |
| `ui-boxes` | `boxes` | ui | Many items |  |
| `ui-inbox` | `inbox` | ui | Empty |  |
| `ui-up` | `trending-up` | ui | Going up |  |
| `ui-down` | `trending-down` | ui | Going down |  |
| `ui-cart-plus` | `shopping-cart` | ui | Order |  |
| `bi-bar` | `chart-no-axes-column` | bi | Column chart | Bar chart |
| `bi-line` | `chart-line` | bi | Trend over time | Takbo |
| `bi-pie` | `chart-pie` | bi | Share of total | Hati |
| `bi-drill` | `list-tree` | bi | See the documents behind this number | Tingnan ang pinanggalingan |
| `bi-saved` | `bookmark` | bi | Saved view | Naka-save na view |
| `bi-pin` | `pin` | bi | Pin to home | I-pin |
| `bi-compare` | `arrow-left-right` | bi | Compare periods | Ikumpara |
| `bi-aging` | `hourglass` | bi | How long unpaid (aging) | Gaano katagal |
| `bi-statement` | `file-spreadsheet` | bi | Financial statement | Pahayag pinansyal |
| `bi-table` | `table` | bi | Table view | Talaan |
| `bi-target` | `target` | bi | Goal / target | Layunin |
| `bi-gauge` | `gauge` | bi | Health score | Kalagayan |
| `bi-funnel` | `chart-bar-decreasing` | bi | Funnel (stage to stage) | Daloy |
| `bi-stale` | `history` | bi | Figures may be old | Luma na ang datos |
| `bi-balance` | `scale` | bi | Balanced / in balance | Balanse |
| `bi-rotate` | `smartphone` | bi | Turn your phone for the wide view | Iikot ang phone |
