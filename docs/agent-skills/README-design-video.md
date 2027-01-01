# Upgraded Design & Video Skills Pack

Original, tool-agnostic skills built for **Grok Bot** and **Grok Build** coding-agent repos. Zero Claude-only dependencies, zero paid API keys, and zero verbatim copying from upstream repos.

---

## 1. Source-to-Skill Mapping

| Source Skill / Repo | Upstream License | Action | Target Skill Folder |
|---|---|---|---|
| `emilkowalski/skills` (`emil-design-eng`) + existing `design-engineering-craft` | MIT | **UPGRADE** | `design-engineering-craft/` |
| `heygen-com/hyperframes` (Apache-2.0) + `OpenMontageInc/OpenMontage` (AGPL-3.0, concepts only) + `remotion-dev/skills` (Remotion license) + existing `agent-video-production` | Mixed (original rewrite) | **UPGRADE** | `agent-video-production/` (+ `scripts/html-to-mp4.mjs`) |
| `teamgroove/diagram-design` (MIT) + `alksnd/archify` (MIT) | MIT | **NEW (Merged)** | `editorial-diagrams/` |
| `wheresryan22/anatomy` | MIT | **NEW** | `interactive-anatomy-explainers/` |
| `benjitaylor/skills/stageshow` ("espectáculo escénico") | No LICENSE file (100% original from scratch) | **NEW** | `product-demo-stageshow/` |
| `storytold/craft-anything` (MIT/Apache-2.0) + `morluto/rea` (MIT) | MIT / Apache-2.0 | **NEW (Merged)** | `clean-room-ui-reverse-engineering/` |
| `DavidHDev/react-bits` (`reactbits.dev`) | MIT + Commons Clause v1.0 | **NEW** | `animated-react-components/` |
| `n0an/ffmpeg-skill` (MIT) + `donghaozhang/ffmpeg-claude-skill` | MIT | **NEW** | `ffmpeg-media-cookbook/` (+ `scripts/probe-and-verify.sh`) |
| `microsoft/playwright-cli` | Apache-2.0 | **NEW** | `playwright-visual-qa/` (+ `scripts/visual-audit.mjs`) |

---

## 2. Why Each Skill Is Better Than the Original

### 1. `design-engineering-craft` *(UPGRADE)*
- **Portable & self-contained:** Removes hardcoded `/workspace/premium-design-toolkit/...` paths from the existing 69-line skill so it works seamlessly in Grok Build repos.
- **Concrete motion timing contract:** Replaces vague taste advice with an exact duration/easing table (exits 25–35% faster than entrances, compositor-only properties, explicit ban on `transition: all`).
- **Complete 7-state & touch/a11y gates:** Enforces concentric border radii (`outer = inner + padding`), `tabular-nums`, fine-pointer hover gating (`@media (hover: hover)`), 44×44 px touch targets, and `prefers-reduced-motion` fallbacks.

### 2. `agent-video-production` *(UPGRADE)*
- **100% free local HTML-to-MP4 engine:** Replaces HyperFrames' proprietary CLI beacon/desktop app and OpenMontage's paid API gateways (Kling, ElevenLabs) with a bundled, deterministic Playwright + FFmpeg renderer (`scripts/html-to-mp4.mjs`).
- **Three unified production lanes:** Covers HTML-to-Video, Remotion React compositions (with strict determinism rules and license awareness), and multi-scene storyboard assembly in one cohesive workflow—upgrading the previous 32-line pointer-only file.
- **Mandatory visual & container QA:** Enforces a pre-production beat sheet, `window.__seekTo(t)` determinism, `ffprobe` metadata checks, and a 3×3 contact-sheet inspection before delivery.

### 3. `editorial-diagrams` *(NEW — merges Diagram Design + Archify)*
- **Best of both worlds in one file:** Combines Diagram Design's 14 editorial diagram types, brand extraction, and ≤18-node complexity budget with Archify's Mermaid input dialect, built-in Light/Dark theme toggle, and 2×/4× PNG/SVG export toolbar.
- **Fixes broken SVG exports:** Requires computed CSS variables to be resolved/embedded when exporting standalone `.svg` files so exported graphics never turn black or invisible.
- **Strict legibility rules:** Mandates arrow-label masking pills, WCAG AA contrast verification in both themes, and clean orthogonal/Bezier routing.

### 4. `interactive-anatomy-explainers` *(NEW)*
- **Lean, reliable core:** Distills a bloated 33 KB upstream prompt (with brittle experimental WebGL/3D beta paths) into a crisp ~100-line deterministic SVG recipe that loads instantly on desktop and mobile.
- **Guaranteed visual geometry:** Provides an exact `iso(x, y, z)` projection + 3-face prism builder, 4-tone directional shading rules, and strict painter's-order depth sorting to eliminate z-fighting.
- **Accessible direct manipulation:** Adds mandatory Play/Pause/Step/Reset controls, keyboard shortcuts, live `tabular-nums` telemetry, and `prefers-reduced-motion` calm start.

### 5. `product-demo-stageshow` *(NEW)*
- **100% original & framework-agnostic:** Written from scratch (since `benjitaylor/skills` has no license file) and works in plain self-contained HTML/CSS/JS as well as React without needing external kit files.
- **Human cursor choreography:** Specifies eased arc travel, hover dwell, click micro-bounce, natural typing cadence, and a ≥1.5s comprehension hold—avoiding robotic linear cursors.
- **Anti-slop content & video export hook:** Bans Lorem Ipsum / "Acme Corp" filler and adds optional `window.__seekTo(t)` support so any walkthrough can be rendered to crisp MP4 via `agent-video-production`.

### 6. `clean-room-ui-reverse-engineering` *(NEW — merges Craft Anything + REA)*
- **Explicit clean-room legal boundary:** Clearly separates measurable evidence (layout geometry, spacing rhythm, state machines, motion curves) from prohibited copying (source code, brand assets, proprietary copy).
- **Zero heavy desktop/binary bloat:** Uses free Playwright DOM/computed-style probes instead of requiring desktop reverse-engineering installers, while preserving REA's evidence-first discipline.
- **Mandatory improvement gate:** Requires documenting ≥2 concrete accessibility, mobile, or performance flaws in the reference and fixing them in the clean-room rebuild.

### 7. `animated-react-components` *(NEW)*
- **Restraint-first anti-slop guardrails:** Prevents the #1 failure mode of React Bits (stacking 8 flashy animations + 500 KB WebGL bundles onto one page) by capping pages to 1–2 focal kinetic moments and prioritizing <3 KB CSS/WAAPI defaults.
- **Production Next.js/SSR safety:** Enforces `"use client"` boundaries, zero hydration mismatches, `next/dynamic({ ssr: false })` for canvas/WebGL, and `IntersectionObserver` pausing off-screen.
- **Accessibility built in:** Requires `aria-label` + `aria-hidden` split-text continuity for screen readers and immediate settled rendering under `prefers-reduced-motion`.

### 8. `ffmpeg-media-cookbook` *(NEW)*
- **Both command text AND real execution:** Unlike `n0an/ffmpeg-skill` (which refuses to run commands or touch files), this skill supports copy-paste recipes *and* a mandatory **probe → run → verify** local workflow with `scripts/probe-and-verify.sh`.
- **Mobile & web playback hardened:** Bakes in `-pix_fmt yuv420p`, `-movflags +faststart`, even-dimension scaling (`-2`), and `-16 LUFS` loudness normalization so outputs never break on Android, iOS, Safari, or WhatsApp.
- **Covers real daily tasks:** Adds 1080p size-optimized compression, two-pass palette GIFs, lossless vs frame-accurate trims, audio ducking/mixing, and 3×3 QA contact sheets.

### 9. `playwright-visual-qa` *(NEW)*
- **Design QA methodology, not just raw CLI flags:** Turns `playwright-cli`'s raw command reference into a repeatable 3-viewport audit (`390×844`, `768×1024`, `1440×900`) with zero-tolerance health gates (console errors, failed requests, horizontal overflow, broken images, font readiness).
- **One-command automation:** Ships with a free `scripts/visual-audit.mjs` script that captures full-page screenshots across all three viewports and outputs a structured `audit-report.json` with non-zero exit on failure.

---

## 3. Skipped Items & Reasons

| Item | Reason Skipped |
|---|---|
| **`anthropics/skills/frontend-design`** | Already covered by installed `frontend-design-brief` (Apache-2.0 attributed adaptation) plus `taste-frontend-pack` and `impeccable-design-playbooks`. |
| **`impeccable`** | Already installed as `impeccable-design-playbooks` (4.5.1 + 4.13.1 refresh). |
| **`taste-skill`** | Already installed as `taste-frontend-pack` (full pinned Taste pack + 2.5.1 copy-voice layer). |
| **`ui-ux-pro-max`** | Already installed as `ui-ux-pro-max-pack` (full offline database + 2026-12-07 refresh). |
| **`hallmark`** | Already installed as `hallmark-anti-slop-gates`. |
| **`GSAP`** | Already installed as 8 official GSAP plugin skills (`gsap-core`, `gsap-react`, `gsap-scrolltrigger`, `gsap-timeline`, `gsap-plugins`, `gsap-frameworks`, `gsap-performance`, `gsap-utils`). |
| **`Figma`** | Already installed as 16 official Figma plugin skills (`figma-use`, `figma-design-to-code`, etc.). |
| **`Higgsfield`** | Commercial paid cloud video-generation API. Replaced with free local/code-rendered workflows in `agent-video-production` (and existing `localai-image-prompt` for local image/video models). |

---

## 4. Evaluation of Suggested Reverse-Engineering Tools

- **`morluto/rea` (MIT License):** *"REA: Reverse Engineer Anything"* — an evidence-first agent toolkit for inspecting how apps, games, and websites work down to runtime/binary evidence and rebuilding them. **How we used it:** We adopted its core *observe → measure evidence → neutral behavioral spec → clean-room rebuild* methodology both to red-team the upstream skills and as a foundational inspiration inside `clean-room-ui-reverse-engineering`.
- **`zhaoxuya520/reverse-skill` (MIT License):** *"Cybersecurity Skills Router · 逆向技能路由包"* — a cybersecurity and binary/malware/CTF reverse-engineering skills router, **not** a tool for reverse-engineering Claude skills. **Not used.**

---

## 5. Licensing Notes

- Every `SKILL.md` and helper script in this pack is **100% original text** written from scratch in our own words; no upstream text or code was copied verbatim.
- **`benjitaylor/skills` (Stageshow)** has no `LICENSE` file in its repository; `product-demo-stageshow` was written completely from scratch as original guidance.
- **`OpenMontageInc/OpenMontage`** is licensed under **AGPL-3.0**; zero code or text was reused—only high-level storyboard-first production concepts informed `agent-video-production`.
- **`DavidHDev/react-bits`** uses **MIT + Commons Clause v1.0** (restricting commercial resale of the React Bits library itself); `animated-react-components` contains zero React Bits source code and provides original, restraint-first React animation guidance.
- **Remotion** requires a commercial license for companies with >3 employees; `agent-video-production` defaults to the 100% free HTML + Playwright + FFmpeg lane and flags Remotion's license tier explicitly.
