#!/usr/bin/env node
// Free 3-viewport Playwright visual + runtime health audit.
// Usage: node visual-audit.mjs --url <http://... or file://...> --out <output-dir>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const args = {};
for (let i = 2; i < process.argv.length; i += 2) {
  args[process.argv[i]?.replace(/^--/, "")] = process.argv[i + 1];
}
if (!args.url || !args.out) {
  console.error("Usage: node visual-audit.mjs --url <url-or-html-path> --out <dir>");
  process.exit(1);
}

const targetUrl = /^https?:\/\/|^file:\/\//.test(args.url)
  ? args.url
  : pathToFileURL(path.resolve(args.url)).href;

fs.mkdirSync(args.out, { recursive: true });
const { chromium } = await import("playwright");
const browser = await chromium.launch({ headless: true });

const viewports = [
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
];

const report = { url: targetUrl, viewports: [] };
let hasFailure = false;

for (const vp of viewports) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  page.on("response", (res) => { if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`); });

  await page.goto(targetUrl, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  const metrics = await page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    const brokenImages = [...document.querySelectorAll("img")]
      .filter((img) => {
        const s = getComputedStyle(img);
        return s.display !== "none" && s.visibility !== "hidden" && (!img.complete || img.naturalWidth === 0);
      })
      .map((img) => img.getAttribute("src") || "(no src)");
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      overflow,
      brokenImages,
      title: document.title,
    };
  });

  const shotPath = path.join(args.out, `${vp.name}.png`);
  await page.screenshot({ path: shotPath, fullPage: true });
  await page.close();

  const ok = !metrics.overflow && metrics.brokenImages.length === 0 && consoleErrors.length === 0 && pageErrors.length === 0 && failedRequests.length === 0;
  if (!ok) hasFailure = true;

  report.viewports.push({ name: vp.name, ok, ...metrics, consoleErrors, pageErrors, failedRequests, screenshot: shotPath });
}

await browser.close();
const reportPath = path.join(args.out, "audit-report.json");
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(hasFailure ? 1 : 0);
