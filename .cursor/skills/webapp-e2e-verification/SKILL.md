---
name: webapp-e2e-verification
description: Use when testing or verifying a local web app or frontend build end-to-end with a headless browser to catch runtime errors, broken flows, layout issues, and accessibility defects.
---

# Webapp E2E Verification

Verify web applications in a real headless browser (Playwright or equivalent free local tooling) using a disciplined **Reconnaissance → Interaction → Assertion** loop instead of assuming a clean build means a working app.

## When to Use

- After building or modifying frontend pages, forms, routing, auth flows, or API integrations.
- Before shipping a UI fix, responsive layout change, or release candidate.

## Workflow

### Step 1: Boot & Readiness Check
1. Determine app type:
   - **Static HTML/dist**: serve via a lightweight local server (e.g., `npx serve` or `python3 -m http.server`) rather than `file://` so CORS, modules, and routing behave realistically.
   - **Dynamic app (Next.js, Vite, Express, etc.)**: start the dev/preview server and poll the HTTP endpoint until it returns `200`—never guess with a blind `sleep 5`.
2. Always tear down any background server process you started before finishing (use `try/finally` or trap handlers).

### Step 2: Reconnaissance Before Clicking
Before writing assertions or clicking blindly:
1. Attach listeners **before** navigation for:
   - `page.on("console")` (collect all `error` and `warning` entries).
   - `page.on("pageerror")` (uncaught exceptions).
   - `page.on("response")` (flag any `status >= 400` network responses).
2. Navigate to the target URL and wait for real readiness (`networkidle` or a specific visible landmark element).
3. Inspect the live DOM / accessible roles (`getByRole`, `getByLabel`, `getByText`) and capture an initial screenshot.

### Step 3: Exercise Critical Flows & Edge States
Test both happy paths and failure/boundary states:
1. **Core user journeys**: navigation, form submit, create/edit/delete, reload persistence.
2. **Error & empty states**: invalid form inputs, empty lists, API error handling (no blank white screens).
3. **Responsive viewports**: verify at desktop (`1280x800`) and mobile (`390x844`)—check for horizontal overflow (`document.documentElement.scrollWidth > window.innerWidth`), clipped buttons, or overlapping text.

### Step 4: Accessibility & Performance Smoke Pass
Run lightweight, free browser checks on every key route:
- **Keyboard navigation**: Tab through interactive controls; confirm focus is visible and modals/menus can be closed with `Escape`.
- **Semantic basics**: Single `<h1>`, inputs have associated labels, icon-only buttons have `aria-label`, images have `alt`.
- **Layout stability & speed**: Check for obvious layout jumps on load and oversized blocking assets in network responses.

### Step 5: Evidence & Verdict
Save screenshots of verified states (and any failures) to a scratch folder, clean up temporary processes, and report:
- Flows tested + pass/fail status.
- Exact console errors, page errors, or 4xx/5xx responses observed (must be **0 unexpected errors** to pass).
- Explicit list of what was *not* tested (e.g., third-party OAuth, real payment gateway).

## Hard Rules

- **Zero silent console/network errors**: A page that "looks fine" while throwing uncaught JS errors or 500 API responses is a **FAIL**.
- **Prefer accessible locators**: Use `getByRole`, `getByLabel`, and `getByText` over brittle CSS chains like `div > div:nth-child(3)`.
- **Condition-based waits only**: Wait for element visibility, text, or API response—never fixed `waitForTimeout(3000)`.
- **Clean teardown**: Never leave orphaned dev servers running on local ports.

## Anti-Patterns

- Declaring a frontend task done because `npm run build` exited 0 without opening the page.
- Testing only at 1440px desktop width and missing broken mobile navigation or horizontal scroll.
- Ignoring failed API calls or React hydration warnings in the browser console.

## Done Definition

- [ ] App served and verified ready before browser navigation.
- [ ] Console, uncaught page error, and 4xx/5xx network listeners attached from the first load.
- [ ] Happy paths, edge/error states, desktop + mobile viewports, and keyboard/a11y smoke checks executed.
- [ ] Screenshot evidence inspected and temporary server processes cleanly stopped.
- [ ] Report lists exact checks run, error counts, and any untested external flows.

## Short Example

```ts
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
await page.goto("http://127.0.0.1:3000/checkout");
await page.getByRole("button", { name: "Pay" }).click();
await expect(page.getByText("Email is required")).toBeVisible();
expect(errors).toEqual([]);
```

---
*Inspired by anthropics/skills (webapp-testing) and addyosmani/agent-skills (webperf, a11y).*
