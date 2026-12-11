# Icons and motion (Simple mode v1.1)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.


Gallery: `icons-motion.html` (open in a browser; every motion demo has a Replay button).
PNGs: `png/im-*.png`. Frame strips: `png/motion/strip-*.png`. Short GIFs: `png/motion/*.gif`. Reduced-motion snapshot: `png/im-motion-reduced.png`.

## 1. Library choice
* **What the app has today (commit cdd8234f):** no icon package. 120 hand-drawn `<svg>` across 28 files, mainly `web/src/shell/ModuleIcon.tsx` (512 lines, stroke 1.75) and `web/src/shared/icons/StatusIcon.tsx`. Sizes and strokes drift between files.
* **Decision:** a vendored **Lucide** subset (lucide-static 1.88.0, ISC licence; some icons derive from Feather, MIT). `icons/build_icons.py` turns the chosen icons into `icons.generated.ts` (path data + names + English/Taglish labels) and `sprite.svg`. No new npm dependency, tree-shaken by construction, same 24-grid and 2px family as the current hand-drawn set, so the switch is visually calm.
* **Alternative (needs owner approval):** add `lucide-solid` as a dependency. Same drawings, but a new package in `package.json`; not needed for 66 icons.
* **Credit:** “Icons: Lucide (ISC), https://lucide.dev” in the About/licences screen and in `icons/LICENSE-LUCIDE.txt`.

## 2. Registry: 66 icons, 13 illustrations
Code uses the semantic name, never the Lucide name. Full table with Taglish labels: `icons/ICON-REGISTRY.md`.

| Group | Count | Names → Lucide drawing |
|---|---|---|
| Modules | 17 | mod-home house · mod-sell receipt-text · mod-pos store · mod-buy shopping-cart · mod-stock package · mod-money wallet · mod-people users · mod-payroll banknote · mod-reports chart-column · mod-settings settings · mod-crm handshake · mod-customers contact · mod-suppliers truck · mod-bank landmark · mod-production factory · mod-service wrench · mod-more layout-grid |
| Actions | 23 | new plus · edit pencil · save check · delete trash-2 · print printer · export download · import upload · approve badge-check · send send · search search · filter funnel · more ellipsis · close x · back arrow-left · refresh refresh-cw · columns columns-3 · transfer arrow-right-left · undo undo-2 · view eye · notify bell · help circle-help · menu menu · calendar calendar |
| Status | 9 | draft pencil-line · pending clock · approved circle-check · paid hand-coins · partial circle-dashed · overdue clock-alert · void ban · synced cloud-check · offline cloud-off |
| Feedback | 7 | success circle-check-big · warning triangle-alert · error circle-alert · info info · lock lock · loading loader-circle · sample sparkles |
| Interface | 10 | chevron-down/left/right · arrow-right · file-text · boxes · inbox · trending-up · trending-down · shopping-cart |

Illustrations (160×120, `icons/illustrations/*.svg`): first-sale, invoices, customers, items, employees, reports, payments, stock-moves, no-results, offline, no-access, inbox-zero, orders. Built from the same icons at 2.75× with a 2px line on a soft brand circle, so they match exactly.

## 3. Rules
| Size | Stroke | Rendered line | Use |
|---|---|---|---|
| 16 (`--icon-sm`) | 2 | ~1.3px | pills, table cells, dense toolbars |
| 20 (`--icon-md`, default) | 1.75 | ~1.5px | buttons, inputs, banners, toasts (the existing sidebar keeps its own `ModuleIcon` 18 px icons) |
| 24 (`--icon-lg`) | 1.5 | ~1.5px | phone tab bar, page headers, KPI chips |

* Colour = `currentColor`. Status icons take the pill tone; module icons are muted, brand-600 when active.
* **Key actions always show the word** (Save, Print, New invoice…). Icon-only is allowed only for close, more (⋯), help and the bell, each with `aria-label` on the button.
* Status = icon + word + tone. Never colour alone.
* One meaning per icon across the app (trash only ever means delete).
* Tap targets 44×44 regardless of icon size.
* Decorative by default (`aria-hidden="true"`, `focusable="false"`). Passing `label` makes it `role="img"` with `aria-label`.

## 4. Motion
All one-shot animations run because the user did something or a state changed; the only loops are loaders (spin, skeleton sweep), and they stop when loading stops.

| Name | Where | Duration / easing | Properties |
|---|---|---|---|
| draw | save check after a successful save; success toast icon | 320ms `--duration-slower`, `--ease-out-strong` | `clip-path: inset()` + opacity (**the one sanctioned exception** to transform/opacity: it's compositor-friendly in Chromium and touches no layout) |
| spin | sync / loading | 800ms `--duration-loop`, linear, loops while loading | transform rotate |
| pulse | payment recorded, approval done, sale finished | 450ms `--duration-deliberate`, `--ease-out-strong` | transform scale .85→1.12→1 + one ring (scale + opacity) |
| nudge | bell, only when a NEW notification arrives | 450ms, `--ease-in-out` | rotate −14° / 10° / −5°, origin top-centre |
| lift | menu item hover inside content (mouse only; the existing sidebar keeps its own hover) | 150ms `--duration-micro` transition | translateY(−1px) |
| shake | blocked delete (always with the reason in words) | 320ms, `--ease-in-out` | translateX ±4px |
| float | empty-state illustration when it first appears | 450ms, `--ease-out-strong`, one cycle | translateY 6px→0 + opacity |
| press | every button | 120ms `--duration-fast` transition | scale(.97) |
| toast | toast enter / leave | 320ms in, 180ms out | translateY + scale + opacity |
| sweep | skeleton while loading > 300ms | 1400ms `--duration-shimmer` loop | translateX |

**Reduced motion:** every keyframe rule sits inside `@media (prefers-reduced-motion: no-preference)`. Under `reduce`, durations collapse to 0 and transforms on hover/press are removed, so the user sees the final, static state immediately (verified: `document.getAnimations().length === 0` after triggering all demos with reduce emulated).

**Performance:** only transform/opacity (plus the documented clip-path); no layout properties, no `filter`/`box-shadow` animation; no JS animation libraries; `will-change` not set by default.

### v1.3 additions (BI)
| Name | Where | Duration / easing | Properties |
|---|---|---|---|
| count | KPI value on first load only | 320ms `--duration-slower`, `--ease-out-strong` | number text from 0 to value (tabular nums, width fixed) |
| plot | chart series on first load only | 450ms `--duration-deliberate`, `--ease-out-strong` | `clip-path: inset(0 100% 0 0)` → `inset(0)` |
| unfold | statement row expand/collapse, drill popover | 180ms, `--ease-out-strong` | height (grid-rows 0fr→1fr) + opacity |

Icons v1.3: 16 BI icons added (group `bi`: bi-bar, bi-line, bi-pie, bi-drill, bi-saved, bi-pin, bi-compare, bi-aging, bi-statement, bi-table, bi-target, bi-gauge, bi-funnel, bi-stale, bi-balance, bi-rotate) → 82 icons in the registry. See BI-AND-REPORTS.md.

## 5. Solid component
Source: `icons/solid/Icon.tsx` (+ `Icon.test.tsx`, 4 tests passing against the app's own vitest/Solid setup in a scratch copy).
```tsx
<Icon name="act-save" />                         // 20px, decorative
<Icon name="st-overdue" size={16} />             // inside a pill
<Icon name="act-notify" animate="nudge" play={unread()} />  // replays when `play` changes
<Icon name="ui-loading" animate="spin" label="Sending sales" />
<IconLabel name="act-print">Print</IconLabel>   // icon + word, the default for actions
```
Props: `name: IconName` (type-checked union from the registry), `size?: 16|20|24`, `label?: string`, `animate?: 'draw'|'spin'|'pulse'|'nudge'|'shake'|'float'`, `play?: unknown` (one-shots run on mount only if set, then each time it changes; `data-animate` is cleared on `animationend`), `class?`.

## 6. Migration
Replace `ModuleIcon.tsx` and `StatusIcon.tsx` with `<Icon>`; delete inline `<svg>` in feature files. The handoff's `tools/check-ui-rules.mjs` fails the build on inline `<svg>`, other icon packages, `@keyframes` outside `web/src/ui/motion.css`, and raw ms durations outside `web/src/ui/`.
