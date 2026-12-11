# BluearmERP Simple mode: design system v1.1

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Status: proposal for review by John and the product owner (9 Dec 2026). Extends `web/src/theme.css`; nothing existing is renamed.
Files: `tokens.css` (tokens), `ui.css` (component spec as CSS), `gallery.html` + `png/` (every component in every state), `contrast.md` (checks), `COMPONENT-INVENTORY.md` (what exists today).

## 1. Who we design for
- **Owner** (e.g. Mark, runs 3 branches): wants "how are we doing, who owes me, what is low" without calling each branch.
- **Bookkeeper** (Jenny): closes the month, chases late payers, runs payroll. Needs accuracy and fewer screens, not fewer features.
- **Cashier / counter staff** (Joel): phone or tablet, busy line, Taglish. Needs big targets, one obvious button, no accounting words.
- **Purchasing / stock staff** (Rodel): what to reorder, what arrived, what moved between branches.
Mode: Operate (task completion, scanability, consistency beat decoration). Ambition shows as precision and restraint. One memorable element only: the **Document trail**.

## 2. Principles (each one is testable)
1. **Plain words first.** Labels use the glossary (`GLOSSARY.md`). Accounting terms appear only as a secondary hint (e.g. "Customers owe you (Accounts receivable)").
2. **One primary action per screen**, top right on desktop, a floating button on phones. Everything else goes under "More".
3. **Show 5–6 columns, not 12.** The rest live in "Columns". Name + code stack in one cell.
4. **Short forms by default.** Required + common fields first; the rest behind "More details". Never more than 8 visible fields before the first save in Simple mode.
5. **Always say where a document is in its life** (Document trail) and the single next step.
6. **No dead ends.** Empty states teach and give one action; errors say what happened and how to fix it; permission screens say who can help.
7. **Phones are first-class.** 44 px targets, 16 px inputs, card lists instead of tables. Phone navigation stays the app's existing drawer + header (and `FloorBottomNav` where it already shows); no new bottom tab bar (nav kept as-is, 10 Dec 2026).
8. **Simple mode is a view, not a fork.** Full mode shows today's screens; switching never deletes or hides data permanently.

## 3. Tokens (see tokens.css)
- **Colour:** brand 50–900 (existing 50/100/500/600/700 kept), neutrals (existing names kept, plus `stroke-strong`, `stroke-input`, `text-muted`, `text-disabled`), semantic triplets (success, warning, danger, info, sample), 6 document-status tones. Rules: no raw Tailwind palette classes in new code; slate-400 for disabled only; accent `#0ea5e9` never as text.
- **Type:** system stack (no font download, good on low-end Android). Scale 12/13/14/16/18/20/24/30. Floor is 12 px. Inputs 16 px on phones. Money uses tabular numbers.
- **Space:** 4 px base: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Page gutter 28 desktop / 16 phone. Card padding 20 / 16.
- **Radius:** sm 6 (chips), md 8 (buttons, inputs), lg 12 (cards, tables), xl 16 (modals, drawers, sheets), full.
- **Elevation:** 1 (cards), 2 (menus, popovers), 3 (modals, toasts). Focus = 2 px brand-600 outline + 3 px brand-200 halo.
- **Motion:** 120 / 180 / 240 ms, `cubic-bezier(.2,0,0,1)`; motion only answers an action (drawer slide, toast, row added). `prefers-reduced-motion` sets all to 0.
- **Breakpoints:** sm 640, md 768, lg 1024, xl 1280. Content layout switches: <768 card lists; ≥768 tables. The shell keeps its own bands (useViewportMode.ts): <1024 drawer, 1024–1279 rail by default, ≥1280 full sidebar — unchanged.
- **Z-index:** sticky 20, header 30, dropdown 40, drawer 50, modal 60, stacked modal 70 (same as `shared/Modal.tsx`), toast 80, tooltip 90.
- **Contrast:** all text pairs ≥ 4.5:1 (see contrast.md). New input border `#8291a6` = 3.21:1.

## 4. Status words → tones (one table for the whole app)
| Tone | Words used in documents |
|---|---|
| draft (slate) | Draft, Not sent, Not started |
| open (brand) | Open, Sent, Waiting for approval, Confirmed, Ready to deliver, Ready to receive, Scheduled |
| partial (amber) | Partly delivered, Partly received, Partly paid, Running low, Due soon |
| done (green) | Done, Delivered, Received, Paid, Approved, Posted, Balanced |
| late (red) | Late, Overdue, Rejected, Over credit limit, Out of stock, Not balanced |
| void (muted, struck) | Void, Cancelled, Archived |

## 5. Component rules (enforced by `.cursor/rules/bluearm-uiux-simplify.mdc`)
- New and migrated screens import from `web/src/ui/` only. No `fixed inset-0`, no raw `<table>`, no raw `<button class="…">`, no palette classes, no `text-[10px]`, no `confirm()`/`alert()`.
- Every component ships these states, each with a Playwright screenshot in the states gallery route `/app/__ui` (dev flag `VITE_UI_GALLERY=1`): default, hover, focus-visible, active, disabled (with reason), loading/skeleton, empty (first-use and no-results), error (field, form, page, network/offline), success, read-only, permission-denied, long content/overflow, sample-data badge.
- Page templates (T1–T10) carry the same states at page level.

## 6. Page templates
| ID | Template | Used for |
|---|---|---|
| T1 | Home / dashboard | role home pages (owner, bookkeeper, cashier, stock) |
| T2 | List (table → card list on phone) | every master list and document list |
| T3 | Record drawer + full record page | customer, item, supplier, employee, any document view |
| T4 | Short form modal / long form page with sections | add/edit records; document entry |
| T5 | Guided flow (Document trail + step body) | quote→cash, PO→bill, transfer, adjustment, payroll, journal |
| T6 | Report (question-first) | 100+ reports |
| T7 | Settings (grouped cards, plain words) | module settings, setup hubs |
| T8 | Counter (POS) | cashier screen, phone/tablet first |
| T9 | Print / document | printable invoices, receipts, BIR forms (layout kept, only type/spacing tokens) |
| BI-* | v1.3 BI variants (replace plain T6 for reports) | BI-H hub · BI-D dashboard · BI-FS statement · BI-LG ledger/book · BI-AG aging · BI-SN snapshot · BI-ST status board · BI-AN analysis · BI-GOV statutory · BI-PR printable · BI-SV saved views — see BI-AND-REPORTS.md |
| T10 | System pages | sign-in (see onboarding plan), errors, permission, 404 |


## 7. v1.1 additions (9 Dec 2026, polish pass)
* **Icons:** vendored Lucide subset, 66 semantic icons + 13 matching line illustrations; sizes 16/20/24 with strokes 2/1.75/1.5; key actions always icon + word. Full rules: `ICONS-AND-MOTION.md`, registry: `../icons/ICON-REGISTRY.md`.
* **Motion tokens:** `--duration-micro` 150, `--duration-slower` 320, `--duration-deliberate` 450, `--duration-loop` 800, `--duration-shimmer` 1400, `--ease-out-strong`, `--ease-in-out` (existing 120/180/240 + `--ease-standard` kept). Ten named animations only (draw, spin, pulse, nudge, lift, shake, float, press, toast, sweep). All static under reduced motion.
* **Charts:** `--chart-1..4`, `--chart-other`, grid/axis/tooltip tokens; rules and a chart.js 4.5 theme in `CHARTS.md`.
* **Empty states:** illustration + one sentence + one Taglish line + one primary action (+ optional secondary link-style button). No duplicate primary CTA on the same screen.
* **Toasts:** bottom-right (desktop) / above the tab bar (phone); success icon draws in; Undo where the action can be undone; errors keep the user's work.
* **Skeletons:** only after 300ms of loading, shaped like the real rows; sweep stops under reduced motion.
* **Focus:** global `:focus-visible` 2px brand outline + 2px offset; buttons add a 5px brand-100 halo; inputs a 3px ring.
* **Type and spacing refinements:** KPI values tabular, KPI icon chips, card headings with module icon chips (Reports, Settings), table cell padding 14px, mobile tab active bar.
* Gallery: `icons-motion.html` (+ `png/im-*.png`, `png/motion/`). Benchmark vs Zoho, Odoo, Fiori, Redwood, Sprout: `BENCHMARK.md`.

## v1.2 — Guided transaction and module hubs
Every document uses the Guided transaction layout (spec: `GUIDED-TRANSACTION.md`, mockup A37): plain status pill → lifecycle steps (`.life`) → document chain (`.chain`) → one next action (`.next`) → lines + summary (`.gt` grid, `.kv`) → "What happens when you post" (`.post`) → related documents (`.rel`) → history (`.acty`). Module homes use the hub layout (`.tiles`, `.hubgrid`, `.todo`): A61 People, A62 CRM, A63 Sell, A64 Buy, A65 Stock, A66 Make, A67 Service; Money = A22, Reports = A29. CSS lives in the "v1.2" block at the end of `ui.css`. Rule: one primary action per screen; the header has no primary button when a NextAction bar is present.

## v1.3 — dashboards, reports and insights
BI components (KpiCard with meaning line, PeriodCompare, FilterBar + SavedViews, ReportHeader, DrillPopover, StatementTable, AgingBar, StatusBoard, ExportMenu, PrintLayout, states, RotateHint, QuestionHub), BI template variants, chart rules and phone patterns: **BI-AND-REPORTS.md**. Gallery: bi-gallery.html → png/bi/. CSS: "v1.3 BI" block in ui.css. Icons: +16 (`bi` group, 82 total). Motion: +count, plot, unfold.
