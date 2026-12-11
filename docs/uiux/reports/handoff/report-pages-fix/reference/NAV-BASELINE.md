# Nav baseline — sidebar + header screenshots (created in RP0)

Package path: `docs/uiux/reports/handoff/report-pages-fix/reference/NAV-BASELINE.md`

<!-- nav-keep-as-is -->
> **Do not modify sidebar/header/nav components.** This baseline exists only to prove the existing sidebar and header stay pixel-identical.

**P02 (the main plan's nav phase) has not been done.** RP0 creates this baseline itself; do not wait for P02 and do not look for P02 files.

## Spec file (new, created by RP0): `web/e2e/uiux/p02-nav-baseline.spec.ts`

What it captures (same as the P02 description in `docs/uiux/reports/handoff/phases/P02-nav-shell.md`):
- **6 routes:** `/app/dashboard`, `/app/reports`, `/app/finance/acct-i/reports/balance-sheet`, `/app/finance/reports/ar-aging`, `/app/inventory/reports/stock-ageing`, `/app/hr/government-reports`
- **3 sizes:** 1440×900 (full sidebar), 1100×800 (rail, collapsed by default), 390×844 (drawer) — at 390 twice: drawer **closed** and drawer **open** (open with the header button `aria-label="Open menu"`, `web/src/shell/AppShell.tsx:482`).
- **Only the shell parts:** the sidebar `aside` (`web/src/shell/AppShell.tsx:395`) and the `header` (`web/src/shell/AppShell.tsx:475`; the header feature tabs are inside it). Content (`main`) is not compared here.
- `maxDiffPixels: 0`, animations disabled.

Skeleton (adjust selectors only if the landmarks differ in the latest code; record it in `docs/uiux/reports/PREFLIGHT.md`):

```ts
import { test, expect } from "@playwright/test";
import { demoAuthAvailable, demoSignIn } from "../helpers/demoSignIn";

const ROUTES = [
  "/app/dashboard",
  "/app/reports",
  "/app/finance/acct-i/reports/balance-sheet",
  "/app/finance/reports/ar-aging",
  "/app/inventory/reports/stock-ageing",
  "/app/hr/government-reports",
];
const SIZES = [
  { name: "1440", width: 1440, height: 900 },
  { name: "1100", width: 1100, height: 800 },
  { name: "390", width: 390, height: 844 },
];

test.describe("nav baseline (sidebar + header)", () => {
  test.skip(!demoAuthAvailable(), "demo/test sign-in not configured (web/.env.local)");
  for (const r of ROUTES) for (const s of SIZES) {
    const states = s.name === "390" ? ["closed", "open"] : ["default"];
    for (const drawer of states) {
      test(`${r} @${s.name} drawer:${drawer}`, async ({ page }) => {
        await page.setViewportSize({ width: s.width, height: s.height });
        await demoSignIn(page);            // local dev + demo/test user only
        await page.goto(r);
        await page.waitForLoadState("networkidle");
        if (drawer === "open") await page.getByRole("button", { name: "Open menu" }).click();
        const aside = page.locator("aside.fixed").first();   // shell sidebar (AppShell.tsx:395)
        const header = page.locator("header.sticky").first(); // shell header (AppShell.tsx:475)
        const opts = { maxDiffPixels: 0, animations: "disabled" as const };
        if (drawer !== "closed") await expect(aside).toHaveScreenshot(`aside-${s.name}-${drawer}.png`, opts);
        await expect(header).toHaveScreenshot(`header-${s.name}-${drawer}.png`, opts);
      });
    }
  }
});
```

## Record the baseline (RP0)
From `web/`:
```
npx playwright test e2e/uiux/p02-nav-baseline.spec.ts --update-snapshots
npx playwright test e2e/uiux/p02-nav-baseline.spec.ts
```
Playwright starts the Vite dev server itself when not in CI (`web/playwright.config.ts`, `webServer.reuseExistingServer: true`). The API must be running locally (`cd api && go run ./cmd/server`). Sign-in uses the demo/test user from `web/.env.local` (`E2E_DEMO_PASSWORD` or `DEMO_USER_PASSWORD`, `web/e2e/helpers/demoSignIn.ts`). **Never print or commit the password.**

Commit the spec and the generated `*-snapshots` folder in the RP0 PR. Later prompts compare against it and must not re-baseline (re-baselining needs the owner's written OK).
