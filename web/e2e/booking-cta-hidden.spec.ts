import { test, expect } from "@playwright/test";
import { demoAuthAvailable, demoSignIn } from "./helpers/demoSignIn";

test.describe("P09 booking CTA off by default", () => {
  test("no booking copy on dashboard at 1440px", async ({ page }) => {
    test.skip(!demoAuthAvailable(), "Set E2E_DEMO_PASSWORD");

    await page.setViewportSize({ width: 1440, height: 900 });
    await demoSignIn(page);
    await page.goto("/app/dashboard");
    await expect(page.getByText(/consultation/i)).toHaveCount(0);
    await expect(page.getByRole("link", { name: /book a free consultation/i })).toHaveCount(0);
  });

  test("no booking copy on dashboard at 390px", async ({ page }) => {
    test.skip(!demoAuthAvailable(), "Set E2E_DEMO_PASSWORD");

    await page.setViewportSize({ width: 390, height: 844 });
    await demoSignIn(page);
    await page.goto("/app/dashboard");
    await expect(page.getByText(/consultation/i)).toHaveCount(0);
  });
});