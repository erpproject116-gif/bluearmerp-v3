---
name: design-engineering-craft
description: Use when building or polishing web UI components, micro-interactions, typography, optical alignment, and state transitions to production craft standards.
---

# Design Engineering Craft

Helper files kept with this skill: `references/emil-design-eng-main.md` (upstream source, MIT, for reference), `references/ui-cheatsheet.md`, and the upstream license.

Inspired by: `emilkowalski/skills` (`emil-design-eng`, MIT) and existing `design-engineering-craft` workflow.

Ship interfaces that feel physically responsive, optically balanced, and fast on real hardware—without relying on bloated animation libraries or vague aesthetic slogans.

## 1. Establish Context Before Styling
Before touching CSS or motion code, confirm five facts from the codebase or brief:
1. **Interaction frequency** — Is this control clicked 50×/day (toolbar, command bar) or once per visit (marketing hero)? High-frequency controls need instant feedback (≤150 ms) and zero decorative flourish.
2. **Input mix** — Mouse/trackpad, touch, keyboard, or mixed? Never assume hover exists.
3. **Design tokens** — Reuse existing CSS variables, spacing scale, and radius scale; do not invent stray hex values.
4. **Performance budget** — Target 60 fps (16.6 ms/frame), CLS < 0.05, and INP < 200 ms.
5. **Reduced motion** — Every motion rule must degrade cleanly under `@media (prefers-reduced-motion: reduce)`.

## 2. Motion & Timing Contract
Use motion to clarify spatial relationships and confirm input—never to stall the user.

| Interaction | Duration | Easing | Rule |
|---|---|---|---|
| Tactile press / active | 80–120 ms | `cubic-bezier(0.2, 0, 0, 1)` | Subtle `scale(0.97)` on buttons/cards; never jump layout |
| Hover / focus highlight | 120–160 ms | `ease-out` | Wrap hover rules in `@media (hover: hover) and (pointer: fine)` |
| Popover / dropdown / tooltip | 150–200 ms enter, 100–140 ms exit | `cubic-bezier(0.16, 1, 0.3, 1)` | Exits are 25–35% faster than entrances; originate from trigger |
| Modal / drawer / sheet | 200–280 ms enter, 150–200 ms exit | Spring or `cubic-bezier(0.22, 1, 0.36, 1)` | Backdrop fades slightly faster than surface settles |
| State crossfade / tab switch | 160–220 ms | `ease-out` | Interruptible: clicking mid-transition reverses cleanly |

### Hard Motion Rules
- **Compositor-only properties:** Animate only `transform`, `opacity`, and `clip-path`. Never animate `width`, `height`, `top`, `left`, `margin`, or `padding`.
- **Never `transition: all`:** Enumerate exact properties (e.g., `transition: transform 150ms ease-out, opacity 150ms ease-out`).
- **No unprompted entrance delays on core UI:** Interactive controls must be clickable immediately, not locked behind staggered hero reveals.
- **Interruptibility:** Use CSS transitions or spring physics that smoothly retarget when the user cancels or clicks rapidly.

## 3. Optical Geometry & Typography
Mathematical centering frequently looks crooked to the human eye. Fix geometry optically:
- **Concentric border radii:** When nesting rounded containers, enforce `outerRadius = innerRadius + padding` (e.g., 16 px card with 8 px padding → 8 px inner button).
- **Icon-text optical alignment:** Play triangles nudge right by 1–2 px; circular badges beside uppercase text align to cap-height, not bounding box.
- **Tabular numbers for live data:** Apply `font-variant-numeric: tabular-nums` to counters, prices, timers, and table columns so digits never jitter during updates.
- **Balanced headings:** Use `text-wrap: balance` on short headings (≤3 lines) and `text-wrap: pretty` on body paragraphs to prevent orphan words.
- **Subpixel crispness:** Prefer 1 px borders with translucent ink (`color-mix(in srgb, currentColor 12%, transparent)` or subtle ring shadows) over heavy opaque strokes; avoid blurry fractional `translateY` on resting text.

## 4. Complete State Matrix
No component is finished until all seven states are designed and tested:
1. **Default** — Clear hierarchy, readable contrast (WCAG AA ≥ 4.5:1 body, ≥ 3:1 UI/large text).
2. **Hover** — Fine-pointer only; unmistakable affordance without layout shift.
3. **Focus-visible** — Distinct `2px` ring with `2px` offset (`:focus-visible`, never stripping focus outlines globally).
4. **Active / Pressed** — Immediate tactile response (`scale(0.97)` or subtle inset tone).
5. **Disabled** — Lowered contrast + `cursor: not-allowed` + `aria-disabled` or `disabled`; never triggers hover/press motion.
6. **Loading / Pending** — Preserve button dimensions (lock width or swap label opacity with centered spinner) so sibling elements never shift.
7. **Error / Empty** — Inline, specific recovery copy right next to the control.

## 5. Touch & Accessibility Guardrails
- **Minimum touch target:** 44×44 px hit area on mobile (use invisible padding or `::after` hit slop if the visible icon is 24×24 px).
- **Safe areas & viewport:** Use `dvh` instead of `100vh` for mobile sheets and respect `env(safe-area-inset-bottom)`.
- **Keyboard parity:** Every hover tooltip or reveal action must work via keyboard focus and `Escape` dismissal.
- **Reduced motion fallback:**
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

## 6. Anti-Patterns to Reject
- Bouncy rubber-band springs on utility buttons, tables, or forms.
- `transition: all 0.3s ease` slapped onto every element.
- Mismatched nested radii (e.g., `rounded-xl` inside `rounded-xl` with `p-3`).
- Sticky hover states lingering after a tap on touchscreens.
- Layout shift when a button changes from "Save" to a loading spinner.
- Custom scrollbars or hijacked scroll physics that fight OS inertia.

## 7. Example: Tactile Action Button Pattern
```css
.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 2.75rem; /* 44px touch target */
  padding: 0 1rem;
  border-radius: var(--radius-md, 8px);
  font-variant-numeric: tabular-nums;
  transition: transform 120ms cubic-bezier(0.2, 0, 0, 1),
              background-color 140ms ease-out,
              box-shadow 140ms ease-out;
}
@media (hover: hover) and (pointer: fine) {
  .btn-primary:hover:not(:disabled) {
    background-color: var(--accent-hover);
  }
}
.btn-primary:active:not(:disabled) {
  transform: scale(0.97);
}
.btn-primary:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
```

## 8. Done Definition
A UI component or refinement pass is complete only when:
- [ ] All 7 interactive states are implemented and verified in light and dark themes (if applicable).
- [ ] Nested border radii obey `outer = inner + padding`.
- [ ] Zero non-compositor properties are animated; no `transition: all` remains.
- [ ] `prefers-reduced-motion: reduce` disables motion without hiding content.
- [ ] Touch targets meet 44×44 px on mobile and hover styles are gated to fine pointers.
- [ ] Rapid clicking / tabbing produces zero stuck states, jitter, or layout shift.
