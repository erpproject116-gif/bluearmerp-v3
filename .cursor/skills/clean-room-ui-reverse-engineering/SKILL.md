---
name: clean-room-ui-reverse-engineering
description: Use when analyzing how a public website, UI pattern, or web interaction works and rebuilding an original, clean-room implementation backed by measured evidence.
---

# Clean-Room UI & Interaction Reverse Engineering

Inspired by: `storytold/craft-anything` (MIT/Apache-2.0) and `morluto/rea` (MIT).

Study how any public web feature, layout system, or interaction actually works using measurable browser evidence—then rebuild a superior, 100% original implementation in your own design language without copying proprietary code, trademarks, or assets.

## 1. Strict Clean-Room Boundary (Hard Rule)
Separate **Observation** from **Implementation** so the output is legally and ethically clean:
- **DO extract:** Layout geometry (grid tracks, max-widths, breakpoints), typographic scale ratios, spacing rhythm, motion timing/easing curves, DOM state transitions, accessibility patterns, and behavioral contracts.
- **NEVER copy:** Source code, minified JS bundles, proprietary CSS stylesheets, SVG logos/illustrations, brand copy, trademarked names, or scraped images/fonts.
- **Always re-skin:** Map the extracted behavioral contract onto the user's own palette, typography, copy, and component architecture.

## 2. Four-Stage Evidence-First Workflow

### Stage 1 — Scope the Target Feature
Define the exact scope before opening a browser:
- Target URL or local app + the **1–3 specific interactions** to study (e.g., *"sticky pricing header collapse"*, *"command palette fuzzy keyboard flow"*, *"magnetic bento card hover"*).
- Do not attempt to "clone the whole site." Isolate the mechanism that makes the feature feel great.

### Stage 2 — Measure & Capture Evidence (Free Browser Tools)
Use Playwright (headless or headed) or DevTools inspection to collect objective measurements—never guess by eyeballing a screenshot:
1. **Computed geometry:** Bounding boxes, `display`, `grid-template-columns`, `gap`, `padding`, `border-radius`, `max-width` at desktop (1440 px) and mobile (390 px).
2. **Typography & contrast:** Computed `font-size`, `line-height`, `letter-spacing`, `font-weight`, and contrast ratio.
3. **Interaction state trace:** Record DOM attributes, ARIA states, and computed `transform` / `opacity` / `transition` values across:
   - Resting state
   - Hover / Focus-visible
   - Active / Click / Drag
   - Open / Expanded / Error / Empty states
4. **Network & timing behavior (if data-driven):** Note optimistic updates, debounce intervals, skeleton loaders, and error fallbacks (observe public responses only; never bypass auth or scrape private data).

### Stage 3 — Write a Neutral Behavioral Specification
Before writing implementation code, distill the evidence into a clean, implementation-agnostic spec:
- **Anatomy:** Component tree and semantic roles (`<dialog>`, `role="tablist"`, etc.).
- **Token table:** Relative spacing scale, type hierarchy, elevation layers, motion durations/easings.
- **State machine:** Explicit table of `State × Event → Next State + Visual Effect`.
- **Upgrades over the reference:** List 2–3 flaws found in the reference (e.g., missing keyboard nav, poor mobile overflow, slow CLS, missing `prefers-reduced-motion`) that your rebuild will fix.

### Stage 4 — Clean-Room Rebuild & Differential Verification
1. Implement the component from scratch using idiomatic code for the target repo (plain HTML/CSS/JS, React, Tailwind, etc.).
2. Verify against your Stage 3 spec—not against the original site's brand look:
   - Every state transition in the state machine works via mouse, touch, and keyboard.
   - Measured layout shift (CLS ≈ 0), smooth 60 fps transitions, and zero console errors.
   - Confirm all planned upgrades over the reference actually hold.

## 3. Quick Playwright Evidence Probe Snippet
```js
// Run inside page.evaluate() on the target element selector
((sel) => {
  const el = document.querySelector(sel);
  if (!el) return null;
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return {
    tag: el.tagName, role: el.getAttribute("role"),
    box: { w: Math.round(r.width), h: Math.round(r.height) },
    layout: { display: cs.display, gap: cs.gap, padding: cs.padding, radius: cs.borderRadius },
    type: { size: cs.fontSize, lineHeight: cs.lineHeight, weight: cs.fontWeight, tracking: cs.letterSpacing },
    motion: { transition: cs.transition, animation: cs.animation },
  };
})(".target-component");
```

## 4. Anti-Patterns to Reject
- Eyeballing a screenshot and guessing arbitrary pixel values when live computed styles are measurable.
- Copying HTML/CSS/JS verbatim and merely swapping hex colors ("reskinning" is not clean-room engineering).
- Reproducing the reference site's accessibility bugs, bloated third-party scripts, or broken mobile layout.
- Bypassing logins, paywalls, or anti-bot protections to inspect gated content.

## 5. Done Definition
- [ ] Evidence sheet recorded with measured geometry, states, and motion timings.
- [ ] Neutral specification written before implementation, including ≥2 deliberate improvements over the reference.
- [ ] Clean-room implementation contains zero copied code, brand assets, or proprietary copy.
- [ ] Verified across desktop (1440 px) and mobile (390 px) with keyboard navigation and `prefers-reduced-motion`.
## 6. Example: Neutral State-Machine Table (Stage 3 Output)
| Current State | User Event | Next State | Visual & ARIA Effect |
|---|---|---|---|
| `Closed` | Click trigger / `⌘K` | `Open-Empty` | Dialog mounts (`opacity 0→1, scale 0.98→1`, 160 ms); focus moves to search input |
| `Open-Empty` | Type query | `Open-Filtered` | List filters synchronously; `aria-activedescendant` highlights item 0 |
| `Open-Filtered` | `ArrowDown` / `ArrowUp` | `Open-Filtered` | Active highlight wraps cleanly; `scrollIntoView({ block: "nearest" })` |
| `Open-*` | `Escape` / backdrop click | `Closed` | Dialog exits in 110 ms; focus returns to original trigger button |
