#!/usr/bin/env node
// Free, deterministic HTML-to-MP4 renderer using Playwright Chromium + FFmpeg.
// Usage: node html-to-mp4.mjs --input scene.html --out out.mp4 [--width 1920] [--height 1080] [--fps 30] [--duration 10] [--crf 18]
import { spawn } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

function parseArgs(argv) {
  const args = { width: 1920, height: 1080, fps: 30, duration: null, crf: 18 };
  for (let i = 2; i < argv.length; i += 2) {
    const k = argv[i]?.replace(/^--/, "");
    const v = argv[i + 1];
    if (!k || v === undefined) continue;
    args[k] = ["width", "height", "fps", "duration", "crf"].includes(k) ? Number(v) : v;
  }
  if (!args.input || !args.out) {
    console.error("Usage: node html-to-mp4.mjs --input scene.html --out out.mp4 [--width 1920] [--height 1080] [--fps 30] [--duration 10]");
    process.exit(1);
  }
  return args;
}

const args = parseArgs(process.argv);
const { chromium } = await import("playwright");

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: args.width, height: args.height }, deviceScaleFactor: 1 });

const targetUrl = /^https?:\/\//.test(args.input) ? args.input : pathToFileURL(path.resolve(args.input)).href;
await page.goto(targetUrl, { waitUntil: "networkidle" });
await page.evaluate(async () => {
  await document.fonts.ready;
  const imgs = [...document.querySelectorAll("img")];
  await Promise.all(imgs.map((img) => (img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r; }))));
});

const duration = args.duration ?? (await page.evaluate(() => window.__DURATION ?? 5));
const totalFrames = Math.max(1, Math.round(duration * args.fps));

const ff = spawn("ffmpeg", [
  "-y",
  "-f", "image2pipe",
  "-vcodec", "png",
  "-r", String(args.fps),
  "-i", "-",
  "-c:v", "libx264",
  "-preset", "medium",
  "-crf", String(args.crf),
  "-pix_fmt", "yuv420p",
  "-movflags", "+faststart",
  args.out,
], { stdio: ["pipe", "inherit", "inherit"] });

for (let frame = 0; frame < totalFrames; frame++) {
  const t = frame / args.fps;
  await page.evaluate((timeSec) => {
    if (typeof window.__seekTo === "function") window.__seekTo(timeSec);
  }, t);
  const png = await page.screenshot({ type: "png" });
  if (!ff.stdin.write(png)) {
    await new Promise((resolve) => ff.stdin.once("drain", resolve));
  }
}

ff.stdin.end();
const exitCode = await new Promise((resolve) => ff.on("close", resolve));
await browser.close();

if (exitCode !== 0) {
  console.error(`ffmpeg exited with code ${exitCode}`);
  process.exit(exitCode || 1);
}
console.log(`Rendered ${totalFrames} frames (${duration}s @ ${args.fps}fps) -> ${args.out}`);
