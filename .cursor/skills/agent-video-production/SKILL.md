---
name: agent-video-production
description: Use when producing code-driven motion graphics, launch films, explainers, animated charts, or multi-scene videos using free HTML/Playwright/FFmpeg or Remotion toolchains.
---

# Agent Video Production (Free HTML/Playwright/FFmpeg Pipeline)

For format-specific playbooks (narrated explainers, repo launch videos, chart animation, infographics, lower thirds, talking-head b-roll, Canvas animation), also load the `motion-video-pack` skill and read its matching reference. This skill supplies the free render pipeline, storyboard contract and verification gates.

Inspired by: `heygen-com/hyperframes` (Apache-2.0), `OpenMontageInc/OpenMontage` (AGPL-3.0, workflow concepts only), `remotion-dev/skills` (composition determinism), and existing `motion-video-pack`.

Produce deterministic, broadcast-crisp 1080p/4K videos entirely from code and free local tools—with zero paid cloud APIs, zero proprietary CLI lock-in, and zero non-deterministic screen-recording jitter.

## 1. Choose the Right Production Lane
Pick one lane before writing code:

| Lane | Stack (100% Free) | Best For |
|---|---|---|
| **A. HTML-to-Video (Default)** | Self-contained HTML/CSS/SVG/GSAP + Playwright headless frame capture + FFmpeg | Launch films, product explainers, title cards, animated charts, vertical reels, lower thirds |
| **B. Remotion React** | Remotion + React + TypeScript (check Remotion's license for teams >3) | Data-heavy React component videos, reusable video templates inside an existing React repo |
| **C. Multi-Scene Assembly** | Storyboard JSON + Lane A/B scenes + local/free stock B-roll + free TTS/audio + FFmpeg concat | Longer narrated videos (60–180s), mixed screencast + motion graphics, social cuts |

> **Paid API Replacement Rule:** Never require paid video gateways (Higgsfield, Runway, Kling, ElevenLabs). For B-roll or voiceover, use (1) code-rendered motion scenes, (2) user-supplied clips or CC0 stock media, (3) local open-source generation (e.g., ComfyUI / local TTS like Piper or `edge-tts`) when installed.

## 2. Pre-Production Storyboard Contract (Mandatory)
Never jump straight into animation code. Write a compact `storyboard.json` or markdown beat sheet first:
- **Canvas:** Resolution (`1920x1080` landscape, `1080x1920` vertical 9:16, or `1080x1080` square) and FPS (`30` for explainers, `60` for snappy UI demos).
- **Duration & Beats:** List every scene with exact start/end seconds, headline (≤7 words), visual focal element, and transition type.
- **Pacing Rule:** Minimum 1.8s hold for any readable text beat; 2.5–4.0s for charts or UI states. Total words on screen ≤ 2.5 words/second.
- **Visual System:** Define 1 background surface, 1 ink color, 1 accent color, and at most 2 font families (preloaded locally or verified via `document.fonts.ready`).

## 3. Deterministic Rendering Rules (Lane A & Lane B)
Frame-by-frame capture fails if animations depend on wall-clock time. Enforce strict determinism:
1. **Single time authority:** Expose `window.__seekTo(timeSec)` (Lane A) or drive everything from `useCurrentFrame() / fps` (Lane B).
2. **Ban wall-clock timers:** Never use `setTimeout`, `setInterval`, `Date.now()`, `performance.now()`, or unpaused CSS `animation` / `transition` for core motion. Drive GSAP with `tl.pause(0)` + `tl.time(t)`, or compute SVG/CSS transforms directly from `t`.
3. **Seeded randomness:** Never call `Math.random()`. Use a deterministic PRNG (e.g., Mulberry32 with a fixed seed) for particles or jitter.
4. **Asset readiness gate:** Wait for `document.fonts.ready` and all `<img>` / `<video>` elements to finish decoding before capturing frame 0.
5. **Safe margins:** Keep all text and logos inside a 5% title-safe margin (10% bottom/right on 9:16 vertical videos for social UI chrome).

## 4. Lane A Workflow: HTML → Deterministic MP4
1. Build `scene.html` at the exact target viewport (e.g. `1920×1080`, `overflow: hidden`, `margin: 0`).
2. Attach all motion to a single paused master timeline or render function:
```js
window.__DURATION = 12; // seconds
window.__seekTo = (t) => {
  masterTimeline.time(t); // or custom pure render(t)
};
```
3. Run the bundled free renderer `scripts/html-to-mp4.mjs` (uses Playwright Chromium + FFmpeg):
```bash
node scripts/html-to-mp4.mjs --input scene.html --out out.mp4 --width 1920 --height 1080 --fps 30 --duration 12
```
4. **Optional audio mix:** Add background music or narration with FFmpeg loudness normalization (`-af loudnorm`) and smooth fade-in/out (`afade`).

## 5. Lane B Workflow: Remotion Rules
When building inside a Remotion project:
- Keep each scene in its own `<Sequence from={...} durationInFrames={...}>` with explicit frame math.
- Use `interpolate(..., { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })` and `spring({ frame, fps, config })`—never unclamped extrapolation.
- Use `<Img>` / `<OffthreadVideo>` from `remotion` instead of raw HTML `<img>`/`<video>` so Remotion awaits decoding.
- Render with `npx remotion render <CompositionId> out.mp4 --codec=h264 --pixel-format=yuv420p`.

## 6. Visual Quality & Anti-Patterns
- **Reject:** Generic glowing purple gradients on black, bouncing emoji bullets, wall-of-text slides, abrupt cuts with zero easing, flickering un-antialiased SVG strokes, or silent dead air when narration was requested.
- **Enforce:** Clear visual hierarchy (one hero focal point per beat), intentional typographic contrast (display ≥ 64 px at 1080p), subtle camera/scale drift (2–4%) on static holds so frames stay alive, and crisp dark/light contrast (≥ 4.5:1).

## 7. Verification & Done Definition
Never deliver a video without inspecting actual rendered frames and container metadata:
- [ ] Run `ffprobe` on the final MP4: confirm exact resolution, FPS, duration, `h264` video + `yuv420p` pixel format, `+faststart` moov atom, and audio stream (if expected).
- [ ] Extract a 3×3 contact sheet (9 evenly spaced frames) via FFmpeg and visually inspect it for clipped text, unloaded fonts, blank frames, or frozen motion.
- [ ] Verify first frame (0.0s) is a clean poster frame (never a blank white/black flash) and last frame holds cleanly.
## 8. Example: Deterministic 10-Second Launch Beat Sheet
```json
{
  "resolution": "1920x1080",
  "fps": 30,
  "durationSec": 10,
  "palette": { "bg": "#0D1117", "surface": "#161B22", "ink": "#F0F6FC", "accent": "#2F81F7" },
  "beats": [
    { "start": 0.0, "end": 2.4, "headline": "Ship 3× faster without guesswork", "visual": "Logo mark + clean kinetic title" },
    { "start": 2.4, "end": 6.2, "headline": "Real-time build telemetry", "visual": "Animated bar chart rising deterministically from t" },
    { "start": 6.2, "end": 8.4, "headline": "Zero config. One command.", "visual": "Terminal typing command + green check" },
    { "start": 8.4, "end": 10.0, "headline": "Try it today", "visual": "URL lockup + calm hold on final poster frame" }
  ]
}
```
