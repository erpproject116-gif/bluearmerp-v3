---
name: editorial-diagrams
description: Use when creating polished technical, architecture, sequence, workflow, ER, or product diagrams as standalone HTML+SVG with light/dark themes, brand styling, and crisp export.
---

# Editorial & Architecture Diagrams

Inspired by: `teamgroove/diagram-design` (MIT) and `alksnd/archify` (MIT).

Generate crisp, publication-ready technical and editorial diagrams as self-contained single-file HTML documents with inline SVG, built-in Light/Dark theme switching, and one-click high-DPI PNG/SVG export—accepting either plain-English descriptions or pasted Mermaid syntax.

## 1. Choose the Exact Diagram Type (14 Types)
Match the user's question to one diagram type before drawing:

| Category | Diagram Types | When to Use |
|---|---|---|
| **Systems & Flow** | `architecture`, `flowchart`, `sequence`, `state-machine`, `data-flow` | Services, APIs, cloud topology, request/response lifecycles, approval/CI pipelines |
| **Structure & Data** | `er-model`, `layer-stack`, `tree`, `org-chart`, `nested` | Schemas, tech stacks, hierarchies, containment boundaries |
| **Strategy & Editorial** | `timeline`, `swimlane`, `quadrant`, `venn`, `pyramid` | Roadmaps, cross-team handoffs, 2×2 trade-offs, overlap/priority models |

> **Mermaid Input Mode:** If the user pastes Mermaid (`flowchart`, `sequenceDiagram`, `stateDiagram`, `erDiagram`), parse its nodes, groups, edges, and labels, then lay it out cleanly in this editorial SVG system rather than dumping default Mermaid output.

## 2. Complexity Budget (Hard Limits)
Dense diagrams fail to communicate. Enforce these ceilings:
- **Nodes per diagram:** 4–14 ideal, **hard max 18**. If a system has >18 nodes, split into an Overview diagram + zoomed Subsystem diagrams.
- **Label length:** Max 3–4 words per node title; optional 1-line subtitle (≤35 chars).
- **Zones / groups:** Max 4–5 dashed/tinted containers per canvas.
- **Edge crossings:** Minimize via layered left-to-right (LR) or top-to-bottom (TB) rank assignment; never draw diagonal spaghetti arrows.
- **Whitespace:** Keep at least 25–35% of the SVG canvas open breathing room.

## 3. Visual System & Optional Brand Extraction
- **Semantic palette (CSS custom properties):** Define `--bg`, `--surface`, `--surface-subtle`, `--border`, `--ink`, `--ink-muted`, `--accent`, `--accent-soft`, `--warn`, `--ok` for both `[data-theme="light"]` and `[data-theme="dark"]`.
- **Brand mode:** If the user provides a brand URL, logo, or palette, extract primary accent + neutral surface + font pairing, then verify **WCAG AA contrast (≥ 4.5:1 text, ≥ 3:1 strokes)** in both light and dark modes—adjusting lightness if needed.
- **Default editorial skin:** Warm paper light mode (`#FAF9F6` canvas, `#FFFFFF` cards, `#18181B` ink, `#2563EB` or `#0F766E` accent) and slate dark mode (`#0B0E14` canvas, `#141923` cards, `#F1F5F9` ink).
- **Typography:** Pair a clean sans (e.g., Inter / system-ui) for node labels with monospace (`JetBrains Mono` / `ui-monospace`) for endpoints, ports, SQL keys, and status badges.

## 4. Core SVG Craft Rules
1. **Explicit `viewBox` & responsive wrapper:** Never clip edges; add ≥40 px outer padding inside the `viewBox`.
2. **Orthogonal or gently curved connectors:** Use rounded right-angle polylines (`M ... L ... Q ...`) or clean cubic Beziers; define crisp `<marker>` arrowheads (`markerUnits="strokeWidth"`) for primary, muted, and bidirectional flows.
3. **Arrow-label masking:** Every label sitting on a connector MUST have an opaque `<rect>` pill behind it using `fill="var(--bg)"` so the arrow line never slashes through text.
4. **Consistent node anatomy:** Fixed height bands (e.g., 56–72 px), aligned grid columns (24 px or 32 px grid), subtle 1–1.5 px strokes, and distinct visual hierarchy between primary actors, data stores (cylinder/stacked pill), external services (dashed border), and callout annotations.
5. **Legend & Title block:** Top-left editorial title + 1-line subtitle; compact horizontal legend strip at the bottom only when ≥2 visual encodings (colors/line styles) are used.

## 5. Built-In Standalone Toolbar (Always Include)
Every output HTML file must be 100% self-contained (zero external JS/CSS dependencies required to render) and include a clean, non-printing (`@media print { display: none }`) floating toolbar with:
- **Light / Dark theme toggle** (persists via `data-theme` attribute on `<html>` and updates SVG CSS vars instantly).
- **Export SVG** (serializes inline `<svg>` with resolved computed CSS variables embedded so the downloaded `.svg` renders identically standalone).
- **Export PNG (2× / 4×)** (renders serialized SVG onto an offscreen `<canvas>` at 2× or 4× scale with the active background fill and downloads crisp PNG).
- **Copy PNG to clipboard** (with graceful fallback message if clipboard API is unavailable).

## 6. Anti-Patterns to Reject
- Overlapping text labels, truncated node titles, or arrows crossing directly through node boxes.
- Rainbow-colored nodes where every box has a different meaningless hue.
- Heavy drop shadows, neon glow filters, or generic Mermaid default blue boxes.
- Exported SVGs that turn black/invisible because they depended on external page CSS variables not embedded in the SVG.

## 7. Example HTML Skeleton
```html
<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8" />
  <title>Checkout Event Flow</title>
  <style>
    :root[data-theme="light"] { --bg:#faf9f6; --surface:#fff; --border:#d4d4d8; --ink:#18181b; --muted:#52525b; --accent:#0f766e; }
    :root[data-theme="dark"]  { --bg:#0b0e14; --surface:#141923; --border:#273043; --ink:#f1f5f9; --muted:#94a3b8; --accent:#2dd4bf; }
    body { margin:0; background:var(--bg); color:var(--ink); font-family:system-ui,sans-serif; }
    .toolbar { position:fixed; top:16px; right:16px; display:flex; gap:8px; }
    svg { display:block; width:100%; max-width:1200px; height:auto; margin:48px auto; }
  </style>
</head>
<body>
  <div class="toolbar">
    <button id="themeBtn">Toggle Theme</button>
    <button id="svgBtn">Export SVG</button>
    <button id="pngBtn">Export 4× PNG</button>
  </div>
  <svg id="diagram" viewBox="0 0 1120 640" xmlns="http://www.w3.org/2000/svg"><!-- Editorial SVG --></svg>
</body>
</html>
```

## 8. Done Definition
- [ ] Single self-contained `.html` file opens offline with zero broken links or console errors.
- [ ] Visually inspected in both Light and Dark themes: zero overlapping labels, zero clipped edges, ≥ 4.5:1 text contrast.
- [ ] Arrow labels are cleanly masked; node count respects the ≤18 complexity budget.
- [ ] Export SVG and Export PNG buttons produce complete, crisp files with active theme colors baked in.
