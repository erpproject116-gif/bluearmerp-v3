---
name: playwright-visual-qa
description: Use when testing, auditing, or visually verifying web pages and interactive UI states across mobile, tablet, and desktop viewports using free Playwright tooling.
---

# Playwright Visual & Functional QA

Inspired by: `microsoft/playwright-cli` (Apache-2.0).

Verify every web UI you build in a real headless Chromium browser before calling it done—catching broken layouts, horizontal overflow, unloaded fonts, console errors, failed images, and broken interactive states automatically.

## 1. When to Run This Gate
Run a browser audit after any meaningful UI change, landing page build, dashboard view, or standalone HTML artifact:
- Local dev server (`http://localhost:3000`), static preview server, or local `file://` HTML deliverable.
- Both before handing work to the user and after fixing any visual bug.

## 2. Standard 3-Viewport Audit Sweep
Never verify only at a single wide desktop monitor size. Always audit three viewports:
1. **Mobile:** `390 × 844` (modern phone portrait — catches overflow, cramped buttons, clipped modals).
2. **Tablet:** `768 × 1024` (portrait tablet — catches awkward grid breakpoints and orphan columns).
3. **Desktop:** `1440 × 900` (standard laptop/desktop — catches stretched line lengths and hero fold framing).

## 3. Automated Health Gates (Zero-Tolerance Checks)
Every audited URL must pass all six automated checks before visual sign-off:
1. **Zero uncaught page errors** (`pageerror`) and **zero console errors** (`console.type() === "error"`).
2. **Zero failed HTTP requests** (status ≥ 400 or failed network fetch for same-origin assets).
3. **Zero horizontal overflow:** `document.documentElement.scrollWidth <= window.innerWidth + 1` at every viewport.
4. **All images decoded:** Every visible `<img>` has `complete === true && naturalWidth > 0`.
5. **Web fonts loaded:** Wait for `await document.fonts.ready` and verify no fallback-only failure on declared custom fonts.
6. **Interactive state smoke test:** Click primary tabs, dropdowns, modals, theme toggles, and form validation states—confirming DOM/ARIA state updates cleanly without errors.

## 4. Fast CLI Workflow (`playwright-cli` or Bundled Script)

### Option A — One-Command Audit Script (Recommended)
Run `scripts/visual-audit.mjs` to test all 3 viewports, collect the JSON health report, and save labeled screenshots in one step:
```bash
node scripts/visual-audit.mjs --url http://localhost:3000 --out ./qa-screenshots
```

### Option B — Interactive `playwright-cli` Session (For Step-by-Step Debugging)
```bash
playwright-cli open http://localhost:3000
playwright-cli snapshot                     # Inspect accessibility tree & element refs (e1, e2...)
playwright-cli click e12                    # Interact via ref
playwright-cli console                      # Check console errors
playwright-cli screenshot --full-page       # Capture visual proof
playwright-cli close
```

## 5. Visual Inspection Checklist (Human/Vision Review)
After the automated gates pass, actually inspect the captured mobile + desktop screenshots for:
- **Above-the-fold clarity:** Hero headline, primary visual, and primary CTA fit cleanly at `1440×900` and `390×844`.
- **Alignment & spacing rhythm:** Consistent padding, no colliding badges, no awkwardly clipped cards.
- **Typography & contrast:** Readable body text (≥16 px mobile), crisp dark/light contrast, no crushed line heights.
- **Reduced motion check:** Optionally test `page.emulateMedia({ reducedMotion: "reduce" })` to verify content is never stuck at `opacity: 0`.

## 6. Anti-Patterns to Reject
- Claiming "the UI looks great" from reading code alone without rendering it in a browser.
- Testing only desktop `1440px` and shipping a broken mobile horizontal scroll.
- Taking a screenshot before `document.fonts.ready` or network images finish loading.
- Ignoring "minor" console errors or 404 favicon/asset requests.

## 7. Done Definition
- [ ] All 3 viewports (`390×844`, `768×1024`, `1440×900`) audited with zero console errors, zero page errors, zero broken images, and zero horizontal overflow.
- [ ] Key interactive controls (navigation, modals, tabs, forms, theme toggle) clicked and verified.
- [ ] Screenshots visually inspected and any layout or contrast defects fixed and re-verified once.
## 8. Example: Expected JSON Audit Output
```json
{
  "url": "http://localhost:3000",
  "viewports": [
    {
      "name": "mobile-390",
      "ok": true,
      "scrollWidth": 390,
      "innerWidth": 390,
      "overflow": false,
      "brokenImages": [],
      "consoleErrors": [],
      "pageErrors": [],
      "failedRequests": [],
      "screenshot": "qa-screenshots/mobile-390.png"
    }
  ]
}
```

### Troubleshooting Common Failures
- **`overflow: true` on mobile:** Usually caused by a fixed-width `px` container, unclipped code block, or wide SVG missing `max-width: 100%`.
- **`brokenImages` non-empty:** Verify relative paths, CORS headers, or lazy-loaded images below the fold (scroll briefly before asserting if `loading="lazy"` is used).
- **Blank screenshot on SPA:** Wait for a domain-specific readiness selector (`page.waitForSelector("main h1")`) in addition to `networkidle`.
