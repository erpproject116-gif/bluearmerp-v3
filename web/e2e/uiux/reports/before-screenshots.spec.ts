import { test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { demoAuthAvailable, demoSignIn } from "../../helpers/demoSignIn";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const csvPath = path.resolve(
  __dirname,
  "../../../../docs/uiux/reports/handoff/report-pages-fix/report-routes.csv",
);
const beforeDir = path.resolve(__dirname, "before");

function loadPaths(): string[] {
  const raw = fs.readFileSync(csvPath, "utf8");
  const lines = raw.trim().split(/\r?\n/);
  const pathIdx = lines[0].split(",").indexOf("path");
  return lines.slice(1).map((line) => line.split(",")[pathIdx]);
}

function slug(p: string) {
  return p.replace(/^\/app\//, "").replace(/\//g, "__");
}

test.describe("report before screenshots (switch OFF = today)", () => {
  test.skip(!demoAuthAvailable(), "demo/test sign-in not configured (web/.env.local)");
  test("capture 1440 and 390 for each report route", async ({ page }) => {
    test.setTimeout(45 * 60 * 1000);
    fs.mkdirSync(beforeDir, { recursive: true });
    await demoSignIn(page);
    for (const route of loadPaths()) {
      for (const width of [1440, 390] as const) {
        await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
        try {
          await page.goto(route, { waitUntil: "networkidle", timeout: 60000 });
          await page.waitForTimeout(400);
          await page.screenshot({
            path: path.join(beforeDir, `${slug(route)}@${width}.png`),
            fullPage: true,
          });
        } catch {
          await page.screenshot({
            path: path.join(beforeDir, `${slug(route)}@${width}-error.png`),
            fullPage: true,
          });
        }
      }
    }
  });
});
