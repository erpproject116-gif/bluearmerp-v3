# Chart style guide (Simple mode v1.1)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.


Live examples: `icons-motion.html#charts`, `png/im-charts.png`, mockups A01 (column) and A30 (line).
The app already uses **chart.js ^4.5.1** (BI module, `BiChart` + `biChartDefaults`). Keep it; apply this theme.

## Palette (tokens.css)
Series order: `--chart-1` #3c50e0 (brand) · `--chart-2` #0f766e · `--chart-3` #b45309 · `--chart-4` #7c3aed · `--chart-other` #8291a6.
* Max 4 named series + "Others". More than that → a table, not a chart.
* Single-series charts: one highlighted bar (today / selected) in `--chart-1`, the rest at 28% opacity.
* Good/bad: green word + ▲ / red word + ▼. Never colour alone.

## Axes and grid
* Horizontal gridlines only, `--chart-grid` #e2e8f0, 1px. No vertical lines, no chart border.
* Axis labels 12px, `--chart-axis` #64748b, tabular numbers.
* Money axis compact: ₱0, ₱25K, ₱1.2M (`fmt_peso`). Bars start at ₱0. Lines may start higher only if the card says so in words (A30: "Chart starts at ₱2.2M").
* Dates: "Wed", "9 Dec", "Nov" — no ISO dates.

## Tooltips
* Dark (`--chart-tooltip-bg` #1c2434), 8px radius, white text, 12px; value line 13px bold tabular.
* Exact money: **₱1,234,567.89** (always centavos), plus one plain comparison ("▲ 12% vs last Wed").
* Desktop: hover. Phone: tap a bar/row; tap elsewhere to close.

## Chart types
| Question | Chart |
|---|---|
| How did each day/month go? | Column (≤12 bars) |
| Is it going up or down? | Line, ≤2 series, second dashed |
| Who/what makes up the total? | Donut ≤4 + Others with the total in the middle, or horizontal bars |
| Anything with many categories | Horizontal bars sorted, or a table |
Never: 3D, pie with >5 slices, dual axes, stacked areas for non-accountants.

## Phone (390px)
Horizontal bars with the value at the end; ≤6 rows; legend below the chart; no pinch-zoom; a "See as table" link under every chart.

## chart.js 4.5 theme (drop into `biChartDefaults`)
```ts
const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
export const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
export const pesoCompact = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', notation: 'compact', maximumFractionDigits: 1 });
export const simpleChartTheme = {
  color: css('--chart-axis'),
  font: { family: 'Inter, system-ui, sans-serif', size: 12 },
  animation: matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 320, easing: 'easeOutQuart' },
  scales: {
    x: { grid: { display: false }, border: { display: false }, ticks: { color: css('--chart-axis') } },
    y: { beginAtZero: true, grid: { color: css('--chart-grid') }, border: { display: false },
         ticks: { color: css('--chart-axis'), maxTicksLimit: 5, callback: (v: number) => pesoCompact.format(v) } },
  },
  plugins: {
    legend: { position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, useBorderRadius: true, borderRadius: 3 } },
    tooltip: { backgroundColor: css('--chart-tooltip-bg'), cornerRadius: 8, padding: 10, displayColors: false,
               callbacks: { label: (c: any) => peso.format(c.parsed.y ?? c.parsed) } },
  },
  datasets: { bar: { borderRadius: 5, maxBarThickness: 40 }, line: { borderWidth: 2.5, tension: 0.25, pointRadius: 0 } },
};
```
Colours for datasets: `[css('--chart-1'), css('--chart-2'), css('--chart-3'), css('--chart-4')]`, then `--chart-other`.

## BI (v1.3)
| Question | Chart | Rules |
|---|---|---|
| How is it moving over time? | Line | ≤ 3 series; forecast/partial period dashed and marked `*`; y-axis need not start at 0 for money trends but say so |
| Which is bigger? (periods, branches) | Column | start at 0; highlight the current bar only; value label on the highlighted bar |
| Why did it change? | Horizontal bars (contributors) | sorted by size; green = helped, red = hurt; sign and ₱ on each bar; max 6 bars + "others" |
| How far along? (stage to stage) | Funnel | counts, not ₱; conversion % between stages |
| Start → changes → end | Bridge (waterfall) | cash flow and budget variance; ends tie to the statement |
| How late? | AgingBar (stacked) | 5 fixed buckets, cool → hot; never a pie |
| Share of a whole | Pie/donut only with ≤ 3 slices | otherwise horizontal bars |

Also: count series never get a ₱ axis (`count_bars`), no dual axes, no 3D, tabular numbers, every chart has a table fallback (screen readers + "View as table"), colours from `--chart-1..4` and the `.age0`–`.age4` classes, and every chart point drills like any number.
