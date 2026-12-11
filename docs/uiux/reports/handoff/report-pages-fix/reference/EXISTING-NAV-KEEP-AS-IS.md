# Existing sidebar and header navigation — KEEP AS-IS

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.

**Decision (owner, 10 Dec 2026, Asia/Manila):** "we should retain the existing sidebar and header navs designs. let's get the report pages fix."

From now on the app's **current sidebar, header (top bar) and header sub-navigation stay exactly as they are**: same structure,
items, order, icons, colours, spacing, collapse and mobile behaviour. Simple mode redesigns **only the content area**
(the children rendered inside `<main>` → `<ModuleAccessGate>` in `AppShell.tsx`). Any mockup (A01–A90) that shows a
different sidebar, top bar, bottom tabs, module switcher or "Simple | Full" switch in the header is **illustrative only for the
content area**: in code the existing nav is kept.

Source checked: box copy of commit **5915f92b** (`/workspace/bluearmerp-security-audit/_work/repo/web/src/shell/`) and the
box copy of **cdd8234f** (`/workspace/bluearmerp-uiux/src/web/src/shell/`): the `shell/`, `shared/reports/` and theme files are
byte-identical in both (only `modules/auth/SignInPage.tsx` differs in `web/src`). The laptop (LAPTOP-0PNPQC1U) was offline on
10 Dec 2026 10:3x AM, so a newer laptop commit could not be checked; re-check before coding (P00 step below).
Visual reference of the real shell: any "before" image, e.g. `before/0084-app-finance-acct-i-reports-balance-sheet-desktop.png`
and `-mobile.png` (rendered from code, labelled).

## 1. Layout (web/src/shell/AppShell.tsx)
```
<div>                                    ← page body (bg --color-body #f1f5f9)
  <aside .erp-surface fixed left-0 inset-y-0 z-50 h-screen border-r border-stroke py-6>   ← sidebar
  <div flex-1 ml-[18.125rem] | ml-[4.5rem] | ml-0>                                         ← main column
    <header .erp-surface sticky top-0 z-30 border-b border-stroke px-4 py-3 shadow-sm sm:px-6 sm:py-4>
    <main flex-1 p-4 sm:p-6>  banners…  <ModuleAccessGate>{page}</ModuleAccessGate>  </main>   ← ONLY THIS IS REDESIGNED
  </div>
  <FloorBottomNav/> (narrow or installed app only, see §4)
</div>
```

## 2. Sidebar
| Part | Today (keep) | Source |
|---|---|---|
| Width | 18.125rem (290 px) expanded with `px-5`; 4.5rem (72 px) collapsed rail with `px-2`; transition `width,padding,transform` 200 ms ease-in-out | `AppShell.tsx` aside, `shell-context.tsx` `sidebarWidth/mainMargin` |
| Collapse | button at the bottom ("Collapse" + chevron `M15 18l-6-6 6-6`, rotates 180° when collapsed); preference in `localStorage["bluearm-sidebar-collapsed"]`; laptop band (1024–1279) defaults to collapsed if the user never chose | `shell-context.tsx` |
| Top | `AppBrandingMark` (logo 40 px or 32 px when collapsed, company name `text-lg font-semibold`) + tagline `text-xs text-text-secondary` | `shared/branding/AppBrandingMark.tsx` |
| Items | `HOME_SIDEBAR_AREAS`: Home (`/app/dashboard`), Reports (`/app/reports`), Stocks (Inventory, Customers & vendors, Locations, Serials, Lots…), After-Sales, Services, Manufacturing (Dashboard, All jobs, Assembly, Cutting, Reports, Production costs…), — separator —, Sales, Purchase, Accounting, — separator —, More Apps, Setup; nested groups expand with a `▸` toggle and an indented `border-l` list | `shell/ecount-top-nav.ts`, `shell/SidebarNav.tsx`, `shell/navGroups.ts` |
| Item style | `rounded-lg text-sm font-medium`, `gap-3 px-3` (nested `gap-2 px-3 py-2`); active `bg-brand-50 text-brand-600` (#ecf3ff / #3c50e0); idle `text-text-secondary` (#5b6b7c), hover `erp-panel` (#f8fafc) + `text-text-primary` (#1c2434); collapsed = icon only with `title` tooltip; unread badge `bg-brand-600 text-[10px] rounded-full` | `SidebarNav.tsx` |
| Icons | `ModuleIcon` — 74 inline SVG cases, 18 px, stroke 1.75, `currentColor` | `shell/ModuleIcon.tsx` |
| Visibility | items filtered by module access, permissions and demo persona (`areaVisible`, `personaAllowsPath`) | `SidebarNav.tsx`, `modules/demo/demoPersonaNav` |
| Bottom block | `border-t` then `BusinessBranchSwitcher`, `UserAccountMenu`, build line `Build <sha> · <time>` (text-xs), collapse button (desktop only) | `AppShell.tsx` |

## 3. Header (top bar) and header sub-navigation
| Part | Today (keep) | Source |
|---|---|---|
| Bar | sticky `erp-surface` (white), `border-b border-stroke`, `shadow-sm`, `px-4 py-3` / `sm:px-6 sm:py-4`, z-30 | `AppShell.tsx` |
| Left | hamburger (36 px, `border-stroke rounded-lg`) only in drawer mode; breadcrumb `text-xs font-medium text-text-secondary` (e.g. "Accounting › Accounting overview › Ledger", duplicates removed); page title `h1 text-lg sm:text-xl font-semibold` + `SampleRecordChip` | `AppShell.tsx` `pageTitle()`, `uniqueCrumbs()` |
| Right | `SampleViewToggle`, demo-tour button (demo only), `LeaveWorkspaceButton`, Search button (icon, "Search", `⌘K` kbd → `CommandPalette`), "Help & guides" link (`text-brand-700`, "Help" on small screens; hidden in installed app), `PresenceAvatars`, `CrmNotificationBell`, `WorkflowGuideHeaderControl` | `AppShell.tsx` |
| Under the bar | `SetupReminderBar`, `CommercialPaywallHost`, then **feature tabs**: `HeaderFeatureTabs` (`.erp-header-features`, wrap, gap 0.25rem; tab `rounded-lg px-3 py-1.5 text-sm font-medium`, active `bg-brand-50 text-brand-600`, overflow under "More") — hidden in the installed app | `AppShell.tsx` `HeaderFeatureTabs`, `branding-shell.css` |
| Module sub-navs (replace feature tabs on their paths) | `HrHeaderNav` (/app/hr), `MasterListHeaderNav`, `TaxMngtHeaderNav` (/app/quotation/tax-mngt), `CollectiveInvoicingHeaderNav` (/app/sales/collective-invoicing), `SerialLotHeaderNav` (/app/inventory/serial-lot), `WmsHeaderNav` (/app/inventory/wms), `ReviewPurchasesHeaderNav`, `AcctIHeaderNav` (/app/finance/acct-i: General ledger, Journal entries, Financial Insights, Chart of accounts, Reports, …, Trial balance, Profit & loss, Balance sheet), `AcctIIHeaderNav` (/app/finance/acct-ii) | `shell/*HeaderNav.tsx`, `shell/*-nav.ts` |

Report pages therefore keep the existing header sub-nav on their paths (e.g. every `/app/finance/acct-i/reports/*` page keeps the Acct-I tabs; `/app/inventory/serial-lot/reports/*` keeps the Serial/Lot tabs; `/app/sales/collective-invoicing/status` keeps the Collective invoicing tabs).

## 4. Responsive behaviour (web/src/shell/useViewportMode.ts)
| Band | Width | Sidebar | Header |
|---|---|---|---|
| xl | ≥ 1280 | fixed, expanded unless the user collapsed it | full |
| laptop | 1024–1279 | fixed; defaults to the 72 px rail if never chosen | full |
| narrow (phone/tablet) | < 1024 | **drawer**: off-canvas (`-translate-x-full`), opened by the hamburger, `shadow-xl`, main column `ml-0` | hamburger + breadcrumb + title; Search shows icon only below `md`; "Help" short label |
| installed app (standalone PWA) | any | drawer | no Help link, no feature tabs, no module sub-navs |

`FloorBottomNav` (fixed bottom bar, `bg-surface/95 backdrop-blur-sm`, 11 px labels, safe-area padding) appears only when: demo persona on narrow/standalone, or installed app, or narrow **and** the user has manufacturing floor access. Items: Home, Production, Stock, Chat, Bell (each only when allowed). There are **no general bottom tabs** for everyone today, and Simple mode does not add any.

## 5. What this means for every design and phase
- Do **not** modify, wrap, restyle, reorder or replace: `web/src/shell/**`, `web/src/App.tsx`, `web/src/routes/**`, `web/src/branding-shell.css`, `web/src/theme.css`, `web/src/theme-dark-compat.css`, `web/src/index.css`, `web/src/App.css`, `web/src/shared/branding/**`, `web/src/shared/ModuleAccessGate.tsx`, `web/src/shared/auth-context.tsx`, `web/src/shared/moduleAccess.ts`, `web/src/shared/permissionCodes.ts`, and the header widgets they mount (`SampleViewToggle`, `PresenceAvatars`, `CrmNotificationBell`, `CommandPalette`, `UserAccountMenu`, `BusinessBranchSwitcher`).
- The mockups' sidebar ("Home / Sales & counter / Buying / Stock / Money in & out / People & payroll / More tools / Reports / Settings"), their top bar (search field, branch pill, Simple|Full pill, bell, help), their phone bottom tabs (Home / Sell / Stock / Money / More) and the "9 plain-word areas" nav map are **superseded**. Only the content area of each mockup is the target.
- The Simple/Full choice is **not** placed in the header. **Decided (owner, 10 Dec 2026): one master switch "Enable Simple view", default OFF for every user, no per-page toggles.** It lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, Home `/app/dashboard`). Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.
- Page titles and breadcrumbs keep coming from the shell (`pageTitle()`); a redesigned page must not render a second competing `h1`. Report content starts with its question line/subtitle and filter bar under the existing header.
- Phone: content must fit the narrow band under the existing header and above `FloorBottomNav` when it shows (add bottom padding equal to its height only inside report content, never by changing the nav).
- Guard: `docs/uiux/reports/handoff/report-pages-fix/check-nav-unchanged.mjs` fails a PR that touches any protected path; Playwright compares a nav-only screenshot (sidebar + header, content masked) before and after each phase (`maxDiffPixels: 0`).
