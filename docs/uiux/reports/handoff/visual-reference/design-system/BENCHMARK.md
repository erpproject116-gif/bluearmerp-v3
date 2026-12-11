# Benchmark: Simple mode v1.1 vs five leading business apps

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.


**How to read this.** Scores are 1–5 judgments made on 9 Dec 2026 (Asia/Manila) from each vendor's **public** product pages, help docs and design-system sites (links below). We did not sign in to or test any of these products hands-on, did not copy their assets, and made no screenshots of them. "BluearmERP today" is scored from screens rendered from the code at commit cdd8234f (the live app was unavailable). "Simple mode v1.1" is scored from **our own mockups**, which no real user has tried yet, so its scores are a target, not a result. Odoo has less official design-system documentation than the others, so its scores are lower-confidence.

Criteria: **Clarity** for non-tech users · **Polish** (visual) · **Consistency** · **Mobile** · **Speed** to finish a task · **Icons/motion** · **Empty/error** states.

| Product | Clarity | Polish | Consistency | Mobile | Speed | Icons/motion | Empty/error | Avg |
|---|---|---|---|---|---|---|---|---|
| BluearmERP today (code renders) | 2 | 3 | 2 | 2 | 2 | 2 | 2 | 2.1 |
| **Simple mode v1.1 (mockups, untested)** | **4** | **4** | **4** | **4** | **4** | **4** | **4** | **4.0** |
| Zoho CRM ("CRM for Everyone") | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3.4 |
| Odoo 18 (lower confidence) | 3 | 4 | 4 | 4 | 4 | 3 | 3 | 3.6 |
| SAP Fiori (Horizon) | 2 | 5 | 5 | 4 | 3 | 5 | 5 | 4.1 |
| Oracle Redwood / NetSuite | 3 | 5 | 4 | 3 | 3 | 4 | 4 | 3.7 |
| Sprout Social (Seeds) | 4 | 5 | 5 | 4 | 4 | 5 | 4 | 4.4 |

Why, in one line each:
* **BluearmERP today:** accountant words on owner screens, settings mixed into daily work, raw "Cannot reach the API" error, hand-drawn icons with drifting sizes, phone layout is the desktop squeezed.
* **Zoho:** big 2024–25 redesign (primary/secondary sidebar, fewer clicks, Canvas mobile views), but CRM jargon and heavy customisation make it busy for a cashier.
* **Odoo 18:** redesigned mobile/PWA, offline-capable POS, fast keyboard flows; plain but dense, generic icons, empty states mostly one-liners.
* **SAP Fiori:** the most complete system — icon explorer with semantics, documented motion durations/easing, illustrated messages for empty/error — but its words and object pages are built for trained enterprise users.
* **Redwood/NetSuite:** beautiful, calm, strong page templates; rollout across NetSuite is still partial, so users meet two styles; mobile is behind desktop.
* **Sprout Social:** the bar for polish — icons paired with text, motion tokens, friendly copy; it is not an ERP, so tasks are simpler by nature.

## Per screen: where Simple mode wins, where it trails, what v1.1 changed
| Screen (mockup) | Best reference | Simple mode wins | Simple mode trails | Closed in v1.1 |
|---|---|---|---|---|
| Home (A01) | Sprout, Redwood | Plain questions ("Customers owe you"), one "Needs your OK" list, branch totals in pesos | Chart was a plain div bar, no tooltip; KPIs lacked visual anchors | Real column chart with exact ₱ tooltip and highlighted today; icon chips on each KPI; quick actions with icons + words |
| List (A06) | Fiori list report, Zoho list | Summary tiles above the list, plain filters, cards on phone | No confirmation after saving; status was colour + dot | Success toast with draw-in check + Undo; status pills now icon + word + tone |
| Create form (A07) | Fiori, Redwood | One column, plain labels, optional fields folded | Icons absent on actions | Save / Print / New use library icons with words; focus ring visible on keyboard |
| Record detail (A08) | Redwood, Fiori object page | Document trail in plain steps, one main action | — (on par) | Status icons, consistent 16/20px sizing |
| POS / counter (A03–A05) | Odoo POS | Big tap targets, offline banner, "sends when back" | Odoo's speed shortcuts and mature offline sync are real and shipped; ours is a mockup | Sync spinner only while sending; synced/offline status icons |
| Reports (A29–A30) | Fiori analytics, Sprout reports | Question-led report menu, no account codes | Charts were missing on phone | Line chart with honest axis note; phone layout uses its own chart size; chart style guide + chart.js theme |
| Settings (A31) | Zoho setup, Odoo settings | Settings grouped by job with a settings search, rarely-used moved to Full mode | Zoho/Odoo let admins reshape layouts and fields without code; Simple mode leaves that to Full mode | Group icons on each card |
| Empty / error (A33–A35) | Fiori illustrated message | Taglish line, one primary action, "your data is safe" error | Previously text + a letter in a box | 13 line illustrations matching the icons, one-cycle float, duplicate CTA removed (A35), offline and no-access illustrated |

**Still trailing after v1.1 (honest list):** no user testing yet (Sprout/Fiori publish research-backed rules); no dark mode; no keyboard shortcuts like Odoo/Zoho; Fiori's icon set (hundreds of semantic icons) is far bigger than our 66, which is intentional but means new modules need new registry entries.

## Sources (public, opened 9 Dec 2026)
* SAP Fiori — Empty states: https://www.sap.com/design-system/fiori-design-web/v1-120/foundations/best-practices/global-patterns/designing-for-empty-states
* SAP Fiori — Illustrated Message: https://www.sap.com/design-system/fiori-design-web/v1-120/ui-elements/illustrated-message-web-component
* SAP Fiori — UX Illustrations: https://www.sap.com/design-system/fiori-design-web/v1-139/foundations/visual/ux-illustrations
* SAP Fiori — Motion design: https://www.sap.com/design-system/fiori-design-web/v1-120/foundations/visual/motion-design
* SAP Fiori — Iconography: https://www.sap.com/design-system/fiori-design-web/v1-84/foundations/visual/iconography/icons
* Oracle Redwood design system: https://redwood.oracle.com/
* NetSuite user experience: https://www.netsuite.com/portal/products/netsuite-experience.shtml
* NetSuite Redwood rollout (TechTarget, Sep 2024): https://www.techtarget.com/news/NetSuite-ERP-gets-Redwood-UX-more-AI-and-procurement/849489/
* Zoho CRM for Everyone announcement: https://www.zoho.com/news/zoho-announces-early-access-to-crm-for-everyone.html
* Zoho CRM improved interface guide: https://help.zoho.com/portal/en/kb/crm/using-crm-for-everyone/transition-guide/articles/transitioning-to-the-improved-zoho-crm-for-everyone-interface
* Zoho Canvas mobile views: https://www.zoho.com/blog/crm/whats-new-in-canvas-2025.html
* Odoo 18 release notes: https://www.odoo.com/odoo-18-release-notes
* Meet Odoo 18 (mobile redesign): https://www.odoo.com/blog/odoo-news-5/meet-odoo-18-1477
* Odoo 18 POS docs: https://www.odoo.com/documentation/18.0/applications/sales/point_of_sale/configuration.html
* Odoo 18 POS interface settings (third party, Cybrosys): https://www.cybrosys.com/blog/an-overview-of-odoo-18-pos-interface-settings
* Sprout Social Seeds — Icon usage: https://seeds.sproutsocial.com/components/icon/usage/
* Sprout Social Seeds — Motion: https://seeds.sproutsocial.com/visual/motion/
* Sprout Social Seeds — Patterns: https://seeds.sproutsocial.com/patterns/
