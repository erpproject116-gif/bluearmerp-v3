import { test, expect } from "@playwright/test";
import path from "node:path";

const demoTemplates = {
  success: true,
  data: {
    templates: [
      { industry_code: "retail", label: "Retail", description: "Shops with branches and daily sales." },
      { industry_code: "manufacturing", label: "Manufacturing", description: "Make-to-stock with BOMs and work orders." },
      { industry_code: "services", label: "Services", description: "Job-based billing and light inventory." },
      { industry_code: "distribution", label: "Distribution", description: "Wholesale plus delivery receipts." },
    ],
  },
  message: "OK",
};

test.describe("/demo signup form layout", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/v1/demo/templates", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(demoTemplates),
      });
    });
  });

  test("desktop shows required fields and industry cards", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/demo");
    await expect(page.getByRole("heading", { name: /Start your free demo/i })).toBeVisible({ timeout: 15000 });

    const requiredInputs = page.locator("input[required]");
    await expect(requiredInputs).toHaveCount(2);

    const industryCards = page.locator('input[type="radio"][name="industry"]');
    await expect(industryCards).toHaveCount(4);

    await page.screenshot({
      path: path.join("e2e", ".evidence", "demo-signup-1440.png"),
      fullPage: true,
    });
  });

  test("mobile shows logo header and industry cards", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/demo");
    await expect(page.getByRole("heading", { name: /Start your free demo/i })).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".lg\\:hidden").getByText("BluearmERP")).toBeVisible();

    const requiredInputs = page.locator("input[required]");
    await expect(requiredInputs).toHaveCount(2);
    await expect(page.locator('input[type="radio"][name="industry"]')).toHaveCount(4);

    await page.screenshot({
      path: path.join("e2e", ".evidence", "demo-signup-390.png"),
      fullPage: true,
    });
  });
});