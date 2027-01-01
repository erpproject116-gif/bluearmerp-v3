---
name: animated-react-components
description: Use when adding curated animated React or Next.js components (kinetic text, ambient backgrounds, tactile cards) with strict restraint, SSR safety, and bundle budgets.
---

# Curated Animated React Components (Restraint-First)

Inspired by: `DavidHDev/react-bits` (MIT + Commons Clause v1.0; original guidance only—zero component code copied).

Add high-craft kinetic typography, interactive surfaces, and ambient motion to React or Next.js apps without turning the page into an unreadable, 500 KB "AI-slop" showcase.

## 1. The Restraint Budget (Hard Limits)
Animated component catalogs fail when agents stack 8 effects onto one page. Enforce this strict per-viewport budget:
- **Maximum 1–2 focal kinetic components per viewport** (e.g., 1 hero kinetic headline OR 1 subtle ambient background + 1 tactile card/button group).
- **Never combine two competing motion systems** in the same section (e.g., no animated WebGL shader background *behind* glitching split-text *above* 3D-tilting cards).
- **Body text stays 100% still:** Never animate paragraphs, navigation links, form inputs, or data tables on scroll.
- **Bundle-size ceiling:** Prefer pure CSS / Web Animations API (<3 KB) or `motion` / `gsap` if already installed. Do NOT pull in Three.js, OGL, or PixiJS (>100 KB gzipped) for a simple hover card or gradient sheen.

## 2. Component Selection Matrix

| Goal | Lightweight Default (Preferred) | Heavy Option (Only If Justified) |
|---|---|---|
| **Hero kinetic headline** | Split-word CSS/WAAPI reveal (`transform: translateY`, stagger 35–50 ms, once only) | Per-character spring physics on short ≤6-word display headlines |
| **Ambient hero backdrop** | Layered CSS radial mesh or subtle SVG noise/grid (<4 KB) | Lazy-loaded canvas/WebGL shader (`dynamic(() => ..., { ssr: false })`, paused off-screen) |
| **Interactive cards / bento** | CSS pointer-tracked spotlight via `--mx`/`--my` CSS vars + subtle border glow | 3D tilt (cap rotation at ≤4 deg, desktop fine-pointer only) |
| **Buttons & magnetic CTAs** | Tactile `scale(0.97)` press + subtle sheen sweep | Subtle magnetic pull (cap displacement at ≤6 px, fine-pointer only) |
| **Numbers & metrics** | `tabular-nums` count-up on first intersection (≤600 ms, ease-out) | Rolling odometer digits for live dashboards |

## 3. Next.js & SSR Hydration Safety Rules
1. **Explicit client boundary:** Place `"use client";` at the top of any component using `useEffect`, `window`, `ResizeObserver`, or pointer events. Keep parent page layouts as Server Components.
2. **Zero hydration mismatches:** Never branch initial JSX on `window.innerWidth`, `Math.random()`, or `matchMedia` during render. Render a clean static server state first, then enable progressive enhancement inside `useEffect`.
3. **Dynamic import for Canvas/WebGL:** Wrap any canvas/WebGL component in `next/dynamic` with `ssr: false` and a matching static CSS fallback so LCP (Largest Contentful Paint) is never blocked.
4. **Pause when off-screen:** Attach an `IntersectionObserver` to every `requestAnimationFrame` loop so animations stop completely when scrolled out of view or when `document.hidden` is true.

## 4. Accessibility & Reduced-Motion Contract
- Check `window.matchMedia("(prefers-reduced-motion: reduce)").matches` before starting any JS/canvas animation loop.
- When reduced motion is active, render the **final settled state immediately** (opacity 1, transform none)—never leave split-text hidden at `opacity: 0`.
- Preserve screen-reader continuity on split-text headlines: put `aria-label={text}` on the heading element and `aria-hidden="true"` on individual animated word/character `<span>`s so screen readers do not spell words letter by letter.

## 5. Example: SSR-Safe, Reduced-Motion-Safe Split-Word Reveal
```tsx
"use client";
import { useEffect, useState } from "react";

export function KineticHeading({ text, className = "" }: { text: string; className?: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { setReady(true); return; }
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <h1 aria-label={text} className={className}>
      {text.split(" ").map((word, i) => (
        <span key={i} aria-hidden="true" style={{ display: "inline-block", overflow: "hidden", marginRight: "0.28em" }}>
          <span
            style={{
              display: "inline-block",
              transform: ready ? "translateY(0)" : "translateY(105%)",
              opacity: ready ? 1 : 0,
              transition: `transform 480ms cubic-bezier(0.16, 1, 0.3, 1) ${i * 45}ms, opacity 320ms ease-out ${i * 45}ms`,
            }}
          >
            {word}
          </span>
        </span>
      ))}
    </h1>
  );
}
```

## 6. Anti-Patterns to Reject
- Installing an entire animation catalog when only one 30-line component is needed.
- Split-text headings that break screen readers into individual letters.
- Infinite `requestAnimationFrame` canvas backgrounds burning laptop batteries while scrolled off-screen.
- Pointer-tilt or magnetic effects firing on mobile touch taps.

## 7. Done Definition
- [ ] At most 1–2 focal kinetic effects per viewport; body copy and forms remain calm.
- [ ] Zero React hydration warnings and zero LCP regression in production build.
- [ ] `prefers-reduced-motion: reduce` renders the complete final state immediately.
- [ ] Off-screen canvas/RAF loops pause automatically via `IntersectionObserver`.
- [ ] Screen-reader text remains intact on any split-text element.
