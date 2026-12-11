import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { demoAuthAvailable, demoSignIn } from "../../helpers/demoSignIn";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const csvPath = path.resolve(
  __dirname,
  "../../../../docs/uiux/reports/handoff/report-pages-fix/report-routes.csv",
);
const outPath = path.resolve(__dirname, "api-baseline.json");

function loadRoutes(): { route_id: string; path: string }[] {
  const raw = fs.readFileSync(csvPath, "utf8");
  const lines = raw.trim().split(/\r?\n/);
  const header = lines[0].split(",");
  const pathIdx = header.indexOf("path");
  const idIdx = header.indexOf("route_id");
  return lines.slice(1).map((line) => {
    // CSV paths have no commas in fields we need; simple split is enough for route_id + path.
    const cols = line.split(",");
    return { route_id: cols[idIdx], path: cols[pathIdx] };
  });
}

test.describe("report API baseline", () => {
  test.skip(!demoAuthAvailable(), "demo/test sign-in not configured (web/.env.local)");
  test("record API calls per report route", async ({ page }) => {
    test.setTimeout(45 * 60 * 1000);
    await demoSignIn(page);
    const routes = loadRoutes();
    const baseline: Record<
      string,
      { path: string; calls: { method: string; pathname: string; queryKeys: string[] }[] }
    > = {};

    for (const route of routes) {
      const seen = new Map<string, { method: string; pathname: string; queryKeys: string[] }>();
      const onReq = (req: import("@playwright/test").Request) => {
        const url = req.url();
        if (!url.includes("/api/")) return;
        let u: URL;
        try {
          u = new URL(url);
        } catch {
          return;
        }
        const queryKeys = [...u.searchParams.keys()].sort();
        const key = `${req.method()} ${u.pathname}?${queryKeys.join(",")}`;
        if (!seen.has(key)) {
          seen.set(key, { method: req.method(), pathname: u.pathname, queryKeys });
        }
      };
      page.on("request", onReq);
      try {
        await page.goto(route.path, { waitUntil: "networkidle", timeout: 60000 });
        await page.waitForTimeout(800);
      } catch (err) {
        baseline[route.route_id] = {
          path: route.path,
          calls: [{ method: "ERROR", pathname: String(err), queryKeys: [] }],
        };
        page.off("request", onReq);
        continue;
      }
      page.off("request", onReq);
      baseline[route.route_id] = {
        path: route.path,
        calls: [...seen.values()].sort((a, b) =>
          `${a.method} ${a.pathname}`.localeCompare(`${b.method} ${b.pathname}`),
        ),
      };
    }

    fs.writeFileSync(outPath, JSON.stringify(baseline, null, 2) + "\n", "utf8");
    expect(Object.keys(baseline).length).toBeGreaterThan(50);
  });
});
