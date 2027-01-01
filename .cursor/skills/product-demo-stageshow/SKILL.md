---
name: product-demo-stageshow
description: Use when building realistic miniature product UI illustrations, marketing hero vignettes, or animated cursor product walkthroughs in HTML/CSS/JS or React.
---

# Product Demo Stageshow (UI Vignettes & Cursor Walkthroughs)

Inspired by: `benjitaylor/skills/stageshow` (original from scratch; zero upstream text or kit files reused).

Build believable miniature product UI—either as a crisp still vignette or a short, choreographed animated cursor walkthrough—that looks like a real shipped product rather than a generic wireframe mockup.

## 1. The Single-Beat Rule
Every product vignette must follow one iron law: **one screen, one action, one unmistakable payoff.**
- Do NOT recreate an entire SaaS app with 12 sidebar links and 6 charts.
- Frame only the exact region of the interface where the feature lives, cropped tightly inside a polished surface card or window frame.
- If animated, run a clean **4–9 second loop** with 4 clear beats:
  1. **Establish (0.8s):** Resting UI is immediately legible.
  2. **Act (1.5–2.5s):** Cursor glides to the target control, hovers, presses, or types realistic input.
  3. **Payoff (1.2–2.0s):** UI responds with a crisp state change (row added, chart updates, badge flips, toast appears).
  4. **Hold & Reset (1.5–2.0s):** Pause long enough for the viewer to read the result, then smoothly reset for the loop.

## 2. Framing & Cropping Techniques
Make the vignette feel editorial and intentional inside a hero or feature card:
- **Edge bleed:** Let one or two edges of the UI window extend past the card boundary with `overflow: hidden` so it reads as a close-up of a larger real app.
- **Spotlight mask:** Optionally apply a subtle bottom or right linear-gradient fade (`mask-image`) to dissolve peripheral chrome while keeping the focal interaction 100% sharp.
- **Minimal window chrome:** Use restrained macOS/browser or mobile status-bar chrome only when it adds context; never let oversized traffic-light dots steal focus.
- **Depth layering:** Place the focal UI card on a quiet, textured or softly tinted stage surface with 1–2 subtle floating elevation layers (e.g., an active command popover or notification toast).

## 3. Domain Authenticity (Anti-Slop Content Rule)
Fake placeholder content instantly exposes a mockup as AI-generated. Enforce:
- **Zero Lorem Ipsum, zero "Acme Corp", zero "John Doe", zero "$12,345.67".**
- Write domain-accurate labels, plausible timestamps (`2m ago`, `14:08`), realistic file names, real-feeling status pills, and varied row lengths.
- Keep micro-typography legible at the rendered card width: body UI text ≥ 12–13 px equivalent, metadata ≥ 11 px, crisp tabular numbers.

## 4. Human Cursor Choreography (Animated Mode)
Robotic straight-line linear cursors ruin the illusion. Animate the synthetic cursor like a real hand:
- **Curved travel:** Move along a gentle arc or use separate X/Y easing (`cubic-bezier(0.22, 1, 0.36, 1)`), 450–700 ms between distant targets.
- **Hover dwell:** Pause 120–180 ms on the target while triggering its real `:hover` highlight state.
- **Click micro-bounce:** Scale cursor to `0.86` for 90 ms alongside a subtle concentric ripple or button `scale(0.97)` press state.
- **Typed input:** Reveal characters at natural cadence (45–75 ms/char) with a blinking caret, never an instant paste unless simulating `⌘V`.
- **Deterministic seek hook (optional video export):** Expose `window.__seekTo(t)` if the user also wants to export the walkthrough as a crisp MP4/WebM via `motion-video-pack` + FFmpeg.

## 5. Framework-Agnostic Implementation
- Deliver in **plain self-contained HTML/CSS/JS** by default (zero build step, drop-in preview), or as a **clean React/Tailwind component** when inside a React repo.
- Keep the entire vignette responsive (container-scaled or cleanly reflowed) and honor `@media (prefers-reduced-motion: reduce)` by rendering the crisp "payoff" still frame with no cursor motion.

## 6. Anti-Patterns to Reject
- Cramming a full 1440 px dashboard scaled down to unreadable 6 px text inside a 400 px feature card.
- Linear robotic cursor snapping instantly between coordinates with no hover or click feedback.
- Generic glowing neon dark-mode SaaS templates with meaningless sparklines.
- Looping so fast (<2.5s) that the viewer cannot read what changed.

## 7. Done Definition
- [ ] Single focal interaction is immediately clear within 1 second of viewing.
- [ ] Zero placeholder text ("Lorem", "Acme", "Test 123") anywhere in the UI.
- [ ] Cursor motion (if animated) includes eased arc travel, hover dwell, press state, UI payoff, and a ≥1.5s comprehension hold.
- [ ] Crisp visual inspection at target card width: no clipped badges, overlapping text, or blurry scaling.
- [ ] `prefers-reduced-motion` displays a clean, complete still frame.
## 8. Example: 4-Beat Cursor Timeline Blueprint
```js
// Deterministic 6.5s walkthrough: click "Approve Deploy" -> status flips to "Live"
const TIMELINE = [
  { t: 0.0, cursor: [260, 190], press: false, status: "Ready",   toast: false },
  { t: 1.1, cursor: [148, 112], press: false, status: "Ready",   toast: false }, // ease into button
  { t: 1.4, cursor: [148, 112], press: true,  status: "Ready",   toast: false }, // click micro-bounce
  { t: 1.6, cursor: [148, 112], press: false, status: "Live",    toast: true  }, // payoff state + toast
  { t: 4.8, cursor: [210, 165], press: false, status: "Live",    toast: true  }, // calm comprehension hold
  { t: 6.5, cursor: [260, 190], press: false, status: "Ready",   toast: false }, // clean loop reset
];
// Interpolate smoothly with cubic ease-out between keyframes, and expose window.__seekTo(t) for MP4 export.
```

### Micro-UI Visual Checklist
- **Card padding & bleed:** Outer stage 24–32 px padding; inner UI frame clipped cleanly on 1–2 edges with `border-radius: 12px` and hairline `1px solid` border.
- **Cursor SVG:** Crisp 20–24 px vector pointer with subtle `drop-shadow(0 2px 4px rgba(0,0,0,0.22))` so it reads on both light and dark UI surfaces.
- **Realism cue:** Include one subtle contextual detail (e.g., keyboard shortcut badge `⌘K`, live relative timestamp `Just now`, or active filter pill) to anchor authenticity.
### Framing Presets (Pick One)
| Surface Slot | Recommended Crop & Scale | Best Subject |
|---|---|---|
| **Hero right / split column** | Bleed bottom + right edges; 560–680 px logical UI | Live interactive dashboard slice or command palette |
| **Feature bento card** | Centered floating surface + subtle bottom fade mask | Single notification, filter bar, or approval toggle |
| **Docs / changelog callout** | Compact 480 px window with subtle 1 px border | Before/after state toggle or keyboard shortcut demo |
