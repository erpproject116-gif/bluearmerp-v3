import fs from "node:fs";
import path from "node:path";

const csvPath = path.join(import.meta.dirname, "../../docs/uiux/coverage.csv");
const lines = fs.readFileSync(csvPath, "utf8").split(/\r?\n/).filter(Boolean).slice(1);
const ids = new Set([
  ...Array.from({ length: 28 }, (_, i) => `A${String(i + 1).padStart(2, "0")}`),
  ...Array.from({ length: 11 }, (_, i) => `A${String(i + 31).padStart(2, "0")}`),
  "A41",
  ...Array.from({ length: 25 }, (_, i) => `A${String(i + 43).padStart(2, "0")}`),
  "A88",
]);
const gated = new Set();
const fullOnly = new Set();
for (const line of lines) {
  const m = line.match(/,"((?:A\d+(?:\s+A\d+)*))"/);
  if (!m) continue;
  const rowIds = m[1].split(/\s+/);
  const hit = rowIds.filter((id) => ids.has(id));
  if (!hit.length) continue;
  const parts = line.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g) ?? [];
  const status = (parts[26] ?? "").replaceAll('"', "");
  for (const id of hit) {
    if (status === "simple-done" || status === "simple-partial") gated.add(id);
    else fullOnly.add(id);
  }
}
for (const id of gated) fullOnly.delete(id);
console.log(`GATED (${gated.size}): ${[...gated].sort().join(", ")}`);
console.log(`FULL-ONLY (${fullOnly.size}): ${[...fullOnly].sort().join(", ")}`);