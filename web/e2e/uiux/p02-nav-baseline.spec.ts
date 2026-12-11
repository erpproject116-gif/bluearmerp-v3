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
  for (const r of ROUTES)
    for (const s of SIZES) {
      const states = s.name === "390" ? ["closed", "open"] : ["default"];
      for (const drawer of states) {
        test(`${r} @${s.name} drawer:${drawer}`, async ({ page }) => {
          await page.setViewportSize({ width: s.width, height: s.height });
          await demoSignIn(page);
          await page.goto(r);
          await page.waitForLoadState("networkidle");
          if (drawer === "open") await page.getByRole("button", { name: "Open menu" }).click();
          const aside = page.locator("aside.fixed").first();
          const header = page.locator("header.sticky").first();
          const opts = { maxDiffPixels: 0, animations: "disabled" as const };
          if (drawer !== "closed") await expect(aside).toHaveScreenshot(`aside-${s.name}-${drawer}.png`, opts);
          await expect(header).toHaveScreenshot(`header-${s.name}-${drawer}.png`, opts);
        });
      }
    }
});
