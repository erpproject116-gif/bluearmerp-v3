# Existing UI components in web/src (as of commit cdd8234f, 9 Dec 2026)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Method: static read of the source (`grep`, `wc`) on a box copy synced to laptop HEAD cdd8234f. "Used in" = number of other .tsx files that reference the component name. Counts are code facts, not opinions.

## Headline numbers (the inconsistency in one table)
| What | Count | Evidence |
|---|---|---|
| Raw `<button>` elements | 2,098 in 458 files | no shared Button component exists (no `export function Button` anywhere) |
| Hand-made overlays (`fixed inset-0`) | 136 in 87 files | vs 37 uses of the shared `Modal` (`shared/Modal.tsx:27`) |
| Raw `<table>` | 255 in 207 files | vs 106 uses of `SpreadsheetGrid` (`shared/SpreadsheetGrid.tsx:104`) |
| Native `confirm()` / `alert()` dialogs | 66 / 5 | browser dialogs: unstyled, English-only, no "what happens" text |
| Hard-coded Tailwind palette classes (`bg-amber-50`, `text-slate-500`, `text-red-600` …) | 3,068 | tokens exist only for brand/neutrals in `theme.css` (17 tokens) |
| Off-scale text sizes `text-[10px]`, `text-[11px]`, `text-[0.65rem]` | 183 | below a 12px floor; hard to read on phones |
| Radius variants (`rounded`, `-md`, `-lg`, `-xl`, `-2xl`, `-full`) | 6 in use (1,589 `rounded-lg`, 515 `rounded`, 497 `rounded-xl`) | no radius tokens |
| `focus-visible:` styles | 3 | vs 55 `outline-none`; inputs recover focus via `.erp-input:focus` in `branding-shell.css:53`, buttons and links mostly do not |
| CSS files that style the app | 5 (`theme.css` 52 lines, `index.css` 73, `App.css` 185, `branding-shell.css` 123, `theme-dark-compat.css` 220) | dark mode is patched per class in `theme-dark-compat.css` |

## Component by component
| Area | Existing component (file:line) | Used in | Duplicates / inconsistencies | Target library component |
|---|---|---|---|---|
| Buttons | none; inline Tailwind strings | 458 files | primary blue, emerald, amber, white variants hand-styled; heights h-8/h-9/h-10/py-2 mixed | `Button` (primary, secondary, ghost, danger, danger-soft; sm/md/lg; loading; icon) |
| Text input | `inputClass` / `toolbarControlClass` strings (`shared/inputClass.ts:1,4`) + `.erp-input` (`branding-shell.css:47`) | 303 files with `<input>` | two class strings; no shared error/help slot | `TextField` |
| Field wrapper | `Field` (`shared/SpreadsheetGrid.tsx:933`), `ModalField` (`shared/ModalField.tsx`, settings-driven labels) | 995 `<Field` uses / 111 `<ModalField` | two wrappers; many forms use bare `<label>` | `FormField` (label, optional tag, help, error, hint) |
| Select / lookup | native `<select>` (366), `LookupCombo` (`shared/LookupCombo.tsx:57`), `ModalLookupField` (`:33`), `UnitLookupCombo` (`:8`) | 86 / 7 / 3 | three lookups with different keyboard behaviour | `Select`, `Combobox` (search + "add new") |
| Date | `DateInput` (`shared/DateInput.tsx:15`) | 59 | native date input; format depends on browser | `DateField` (shows weekday, PH format) |
| Number / money | `DecimalInput` (`shared/DecimalInput.tsx:16`), `MoneyCell` (`shared/MoneyCell.tsx:16`) | 20 / 4 | most money inputs are plain `<input type=number>` | `NumberField`, `MoneyField` (₱, 2 decimals, right aligned) |
| Data table | `SpreadsheetGrid` (`shared/SpreadsheetGrid.tsx:104`, 996 lines), `erp-grid` CSS (`index.css`) | 94 files | 255 raw tables elsewhere; grid shows 8–12 columns by default; toolbar has 8–10 controls | `DataTable` + `CardList` (mobile) + `ColumnPicker` |
| Entity form modal | `EntityModal` (`shared/SpreadsheetGrid.tsx:840`), `WideEntityModal` (`shared/WideEntityModal.tsx:8`) | 75 / 16 | grid children become the modal; long single-column forms | `FormModal`, `RecordDrawer` |
| Modal | `Modal` (`shared/Modal.tsx:27`, z-60/70) | 35 files | no focus trap (only `autofocus` on Close, line 69); 136 custom overlays | `Modal`, `Drawer`, `BottomSheet`, `ConfirmDialog` |
| Confirm | native `confirm()` ×66; `BulkLifecycleConfirmModal` (`shared/BulkLifecycleConfirmModal.tsx:31`) | 3 | browser dialog vs styled modal | `ConfirmDialog` (destructive variant, reason field) |
| Toast | `toast.tsx:46` | 279 | good coverage; messages often default to "Created." / "Updated." (`shared/api.ts` defaultSuccessMessage) | `Toast` with next-step action and Undo |
| Banners | `AlertBanner` (1 use), `SampleDataBanner`, `DemoTenantBanner`, `EntitlementBanner`, `SetupReminderBar`, `ReconciliationBanner` | 1–2 each | six banner components with six looks | `Banner` (info, warning, danger, success, sample) |
| Loading | `LoadingText` (60), `PageLoader` (2) | | text "Loading…" swaps layout | `Skeleton` (row, card, page) |
| Empty states | none shared; grid shows "No rows yet. Press F2 to create one." | 94 grids | keyboard jargon, no guidance | `EmptyState` (first-use vs no-results) |
| Status | `StageBadge` (2), `StatusIcon` (3), `SampleRecordChip` (1), many per-module `*StatusFilter`/`ProgressStatusMenu` | | each module colours statuses itself | `StatusPill` (6 tones), `Badge`, `SampleBadge` |
| Filters | `CollapsibleFilterPanel` (23) | | status select + search + 8 toolbar buttons | `FilterBar` (search + chips) |
| Tabs | header feature tabs (`shell/modules.ts`, 248 tabs incl. in-page) + ad-hoc in-page tab buttons | | no shared Tabs component | `Tabs` (max 5 + More) |
| Guidance | `ModalFormGuide` (24), `WorkflowGuideHeader` (3), `PageCoachMark` (2), `TermHint` (2), `inlineGuides.tsx` | | four guidance systems | `InlineHelp`, `TermHint`, `DocumentTrail` |
| Steppers | none; flows use "Load slip", `ProgressStatusMenu`, `GenerateOtherSlipsMenu` | | flow position is invisible | `DocumentTrail` (signature component) |
| Page header | inline per page (`<h1 class="text-lg font-semibold">` + `<p>`) + header feature tabs | | title duplicated in top bar and page body | `PageHeader` (crumb, title, why, one primary, More) |
| Nav shell (KEEP AS-IS, not part of the library work) | `SidebarNav.tsx` (837 lines), `navGroups.ts` (8 groups, 28 module entries, 11 links, 6 sub-branches), `FloorBottomNav.tsx`, `CommandPalette.tsx` | | 31 modules; nested sub-branches 3 levels deep | `AppShell`, `SideNav` (8 task groups), `MobileTabBar` |
| KPI / charts | dashboard cards inline, `BiChart` (`shared/charts/BiChart.tsx`) | | | `KpiCard`, `Chart` wrapper |
| Upload | `AttachmentsField` (10), `AvatarUploadButton`, CSV import buttons | | | `FileUpload` |
| Pagination | inside `SpreadsheetGrid`; `PageJumpControl` (3) | | "Rows 20 / Previous / Next" without counts in words | `Pagination` |
| Mode toggle | `ViewModeToggle` (5) | | | `SimpleViewMasterSwitch` — ONE master switch in the Customize Home panel, default OFF; no per-page mode toggle |


## Icons (v1.1 finding)
The app has **no icon library**: 120 inline `<svg>` across 28 files, mostly `web/src/shell/ModuleIcon.tsx` (512 lines) and `web/src/shared/icons/StatusIcon.tsx`. Replace both with `web/src/ui/Icon.tsx` (+ `icons.generated.ts`, `motion.css`) from the handoff; see `ICONS-AND-MOTION.md` §6.
