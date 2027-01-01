---
name: interactive-anatomy-explainers
description: Use when building interactive isometric SVG mechanical or cutaway explainers that visualize a system, algorithm, or device as a tactile physical object with live readouts.
---

# Interactive Anatomy Explainers

Inspired by: `wheresryan22/anatomy` (MIT).

Turn abstract software, engineering, or scientific concepts into tactile, interactive **isometric SVG physical objects** (cutaway test rigs, dial gauges, rotary locks, sorting cabinets, hydraulic valves, circuit plotters) that users can play with directly in docs, blog posts, or landing pages.

## 1. The Core Metaphor Rule
Before drawing a single polygon, translate the abstract concept into a **concrete physical mechanism** where every moving part maps 1:1 to a real variable:
- Rate limiter → **Token bucket with drip valve, overflow spout, and pressure gauge**.
- Cache / LRU eviction → **Spring-loaded brass card rack with a sliding index arm**.
- Load balancer → **Mechanical track switch routing weighted balls into three bins**.
- Neural attention / matrix multiply → **Cross-wired patch bay with glowing bus bars and dial weights**.
- Encryption / hashing → **Multi-rotor mechanical tumbler lock with keyed pins**.

> Never draw generic floating boxes connected by arrows—use `editorial-diagrams` for that. This skill is specifically for **physical-object mechanical explainers**.

## 2. Deterministic Isometric Geometry
Use a clean dimetric/isometric projection helper in pure TypeScript/JS (works framework-free or inside React):
```js
const COS30 = Math.cos(Math.PI / 6); // 0.8660254
const SIN30 = 0.5;
function iso(x, y, z, originX = 480, originY = 260, scale = 1) {
  return [
    originX + (x - y) * COS30 * scale,
    originY + (x + y) * SIN30 * scale - z * scale,
  ];
}
```
- **Three visible faces per solid prism:** Top (`z = z1`), Left-front (`y = y1`), Right-front (`x = x1`).
- **Four-tone directional shading:** For every material (brushed aluminum, matte slate, brass, copper, glass, accent enamel), define 4 deliberate stops:
  1. **Top face** (brightest — overhead key light)
  2. **Left face** (mid-light — soft fill)
  3. **Right face** (deepest shadow — 18–28% darker)
  4. **Crisp edge stroke** (0.75–1.25 px subtle highlight or ink line to separate adjacent parts)
- **Strict Painter's Order:** Sort static and dynamic solids back-to-front by their depth key `depth = x + y - z * 0.01` (or explicit layer groups: baseplate → back walls → internal moving mechanism → front cutaway housing → labels & leader lines). Never let a rear part bleed through a foreground face.

## 3. Craft Density & Framed Card Layout
A convincing mechanical illustration earns its detail through small, purposeful sub-parts:
- **Include real mechanical cues:** Baseplate chamfer, corner hex screws, engraved tick marks on gauges, recessed slots, shadow cast onto the floor plane (`opacity: 0.14`), and cutaway walls showing internal motion.
- **Framed museum-plate presentation:** Wrap the SVG inside a clean card with:
  1. **Header bar:** Concise title + 1-line interaction hint (e.g., *"Drag the load slider or press Space to step"*).
  2. **Isometric stage:** Responsive `viewBox` (`preserveAspectRatio="xMidYMid meet"`), crisp vector rendering.
  3. **Live readout strip:** Monospace `tabular-nums` telemetry showing exact live values (e.g., `TOKENS: 7/10 · RATE: 2.0/s · DROPPED: 0`).
  4. **Tactile control bar:** Play/Pause button, Step button, Reset button, and 1–2 direct-manipulation sliders or mode toggles.

## 4. Calm Motion & Direct Manipulation
- **Eased physical motion:** Use critically damped springs or smooth cubic easing—never frantic linear loops.
- **Direct manipulation:** Let users scrub a slider, click parts to inspect them (showing a clean callout), or toggle regimes (e.g., *Normal* vs *Burst* vs *Failure*).
- **Keyboard & touch accessibility:**
  - All controls are native `<button>` / `<input type="range">` with clear `aria-label`s.
  - `Space` toggles play/pause; arrow keys nudge the primary parameter.
  - Respect `prefers-reduced-motion: reduce`: start paused in a clear explanatory state while still allowing manual stepping/scrubbing.

## 5. Anti-Patterns to Reject
- Broken painter's order where background gears overlap foreground housing.
- Flat 2D clip-art rectangles tilted with CSS `rotate()` instead of true 3-face isometric solids.
- Heavy WebGL/Three.js scenes for a simple mechanism when crisp 25 KB inline SVG loads instantly and scales infinitely.
- Unlabeled controls or animations that loop forever with no play/pause or live numeric readout.
- Cluttered callout arrows colliding with moving parts.

## 6. Done Definition
- [ ] Concept is embodied as a recognizable physical mechanism with ≥10 distinct shaded sub-parts.
- [ ] Four-tone shading and painter's order are verified visually with zero z-fighting or face overlap.
- [ ] Interactive controls (Play/Pause, Reset, ≥1 parameter control) visibly drive the mechanism and update the live `tabular-nums` readout in real time.
- [ ] Runs cleanly offline in a single HTML file (or React component) with zero console errors, responsive at 390 px mobile and 1280 px desktop.
- [ ] `prefers-reduced-motion` starts calm/paused without breaking manual interaction.
## 7. Example: 3-Face Isometric Prism SVG Builder
```js
function drawPrism(x, y, z, dx, dy, dz, mat) {
  const p = (ix, iy, iz) => iso(ix, iy, iz).map((n) => n.toFixed(1)).join(",");
  const top   = [p(x, y, z+dz), p(x+dx, y, z+dz), p(x+dx, y+dy, z+dz), p(x, y+dy, z+dz)].join(" ");
  const left  = [p(x, y+dy, z), p(x+dx, y+dy, z), p(x+dx, y+dy, z+dz), p(x, y+dy, z+dz)].join(" ");
  const right = [p(x+dx, y, z), p(x+dx, y+dy, z), p(x+dx, y+dy, z+dz), p(x+dx, y, z+dz)].join(" ");
  return `<g stroke="${mat.edge}" stroke-width="0.9" stroke-linejoin="round">
    <polygon points="${left}"  fill="${mat.left}" />
    <polygon points="${right}" fill="${mat.right}" />
    <polygon points="${top}"   fill="${mat.top}" />
  </g>`;
}
```
