# Contrast checks (WCAG 2.x relative-luminance formula, computed 9 Dec 2026)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Text needs 4.5:1 (normal) or 3:1 (large: 24px, or 18.66px bold). Non-text UI (input borders, focus rings) needs 3:1.

| Pair | FG | BG | Ratio | Result |
|---|---|---|---|---|
| text-primary on surface | `#1c2434` | `#ffffff` | 15.54:1 | PASS |
| text-primary on body | `#1c2434` | `#f1f5f9` | 14.19:1 | PASS |
| text-secondary on surface | `#5b6b7c` | `#ffffff` | 5.47:1 | PASS |
| text-secondary on body | `#5b6b7c` | `#f1f5f9` | 4.99:1 | PASS |
| label on surface | `#475569` | `#ffffff` | 7.58:1 | PASS |
| text-muted on surface | `#64748b` | `#ffffff` | 4.76:1 | PASS |
| text-muted on panel | `#64748b` | `#f8fafc` | 4.55:1 | PASS |
| text-disabled on surface (disabled only) | `#94a3b8` | `#ffffff` | 2.56:1 | FAIL |
| white on brand-600 (primary button) | `#ffffff` | `#3c50e0` | 6.15:1 | PASS |
| white on brand-700 (hover) | `#ffffff` | `#3641c9` | 7.62:1 | PASS |
| brand-700 on brand-50 (selected nav) | `#3641c9` | `#ecf3ff` | 6.83:1 | PASS |
| brand-600 link on surface | `#3c50e0` | `#ffffff` | 6.15:1 | PASS |
| success on success-bg | `#15803d` | `#f0fdf4` | 4.79:1 | PASS |
| warning on warning-bg | `#b45309` | `#fffbeb` | 4.84:1 | PASS |
| danger on danger-bg | `#b91c1c` | `#fef2f2` | 5.91:1 | PASS |
| info on info-bg | `#0369a1` | `#f0f9ff` | 5.57:1 | PASS |
| sample on sample-bg | `#6d28d9` | `#f5f3ff` | 6.48:1 | PASS |
| status-draft | `#475569` | `#f1f5f9` | 6.92:1 | PASS |
| status-open | `#3641c9` | `#ecf3ff` | 6.83:1 | PASS |
| status-partial | `#b45309` | `#fffbeb` | 4.84:1 | PASS |
| status-done | `#15803d` | `#f0fdf4` | 4.79:1 | PASS |
| status-late | `#b91c1c` | `#fef2f2` | 5.91:1 | PASS |
| status-void | `#64748b` | `#f8fafc` | 4.55:1 | PASS |
| white on danger (destructive button) | `#ffffff` | `#b91c1c` | 6.47:1 | PASS |
| accent #0ea5e9 on white (current, as text) | `#0ea5e9` | `#ffffff` | 2.77:1 | FAIL |
| slate-400 #94a3b8 on white (current muted use) | `#94a3b8` | `#ffffff` | 2.56:1 | FAIL |
| old input border #cbd5e1 vs surface (non-text) | `#cbd5e1` | `#ffffff` | 1.48:1 | FAIL (replaced) |
| focus ring brand-600 vs surface (non-text) | `#3c50e0` | `#ffffff` | 6.15:1 | PASS |
| dark: text-primary on surface | `#f1f5f9` | `#1a2332` | 14.41:1 | PASS |
| dark: text-secondary on surface | `#b6c2d3` | `#1a2332` | 8.75:1 | PASS |
| dark: success on success-bg | `#4ade80` | `#0f2a1b` | 8.81:1 | PASS |
| dark: danger on danger-bg | `#f87171` | `#2c1414` | 6.24:1 | PASS |
| dark: warning on warning-bg | `#fbbf24` | `#2b2110` | 9.47:1 | PASS |
| dark: sample on sample-bg | `#c4b5fd` | `#221a3a` | 8.91:1 | PASS |
| new --color-stroke-input vs surface (non-text) | `#8291a6` | `#ffffff` | 3.21:1 | PASS |

Rules from these results:
- `#94a3b8` (slate-400) is used today as information text (hints, empty-table text, captions): 2.56:1, fails. From now on it is for disabled controls only. Hints use `--color-text-muted` (#64748b, 4.76:1).
- `#0ea5e9` (accent) fails as text (2.77:1). Use it in charts and decoration only.
- Inputs today use `border-stroke` #e2e8f0 / #cbd5e1 (1.2-1.5:1). New `--color-stroke-input` #8291a6 gives 3.21:1. The focus ring is brand-600 (6.15:1) plus a 3px brand-200 halo.
- Status never relies on colour alone: every pill has a word, and late/void also get an icon.
