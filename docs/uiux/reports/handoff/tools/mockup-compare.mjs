#!/usr/bin/env node
// Side-by-side + diff % between an app screenshot and a mockup PNG. Needs devDependencies pngjs + pixelmatch.
// Usage: node scripts/mockup-compare.mjs app.png mockup.png [outDir]
import { PNG } from "pngjs"; import pixelmatch from "pixelmatch";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"; import { basename, join } from "node:path";
const [a, b, out = "e2e/uiux/compare"] = process.argv.slice(2);
const A = PNG.sync.read(readFileSync(a)), B = PNG.sync.read(readFileSync(b));
const w = Math.min(A.width, B.width), h = Math.min(A.height, B.height);
const crop = (img) => { const o = new PNG({ width: w, height: h }); PNG.bitblt(img, o, 0, 0, w, h, 0, 0); return o; };
const ca = crop(A), cb = crop(B), diff = new PNG({ width: w, height: h });
const n = pixelmatch(ca.data, cb.data, diff.data, w, h, { threshold: 0.2 });
const side = new PNG({ width: w * 3, height: h });
PNG.bitblt(ca, side, 0, 0, w, h, 0, 0); PNG.bitblt(cb, side, 0, 0, w, h, w, 0); PNG.bitblt(diff, side, 0, 0, w, h, w * 2, 0);
mkdirSync(out, { recursive: true }); const f = join(out, basename(a).replace(/\.png$/, "") + "-vs-mockup.png");
writeFileSync(f, PNG.sync.write(side)); console.log(`${(100 * n / (w * h)).toFixed(1)}% pixels differ -> ${f}`);
