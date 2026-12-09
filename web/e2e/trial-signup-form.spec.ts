import { test, expect } from "@playwright/test";
import path from "node:path";

test.describe("/signup trial form layout", () => {
  test("desktop shows 3 fields and no mobile field", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/signup");
    await expect(page.getByRole("heading", { name: /Start your free 14-day trial/i })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByLabel("Full name")).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(page.getByLabel(/mobile/i)).toHaveCount(0);
    await expect(page.getByLabel(/confirm password/i)).toHaveCount(0);
    await page.screenshot({
      path: path.join("e2e", ".evidence", "trial-signup-1440.png"),
      fullPage: true,
    });
  });

  test("mobile shows 3 fields", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/signup");
    await expect(page.getByRole("heading", { name: /Start your free 14-day trial/i })).toBeVisible({
      timeout: 15000,
    });
    const required = page.locator("form input[required]");
    await expect(required).toHaveCount(3);
    await page.screenshot({
      path: path.join("e2e", ".evidence", "trial-signup-390.png"),
      fullPage: true,
    });
  });
});