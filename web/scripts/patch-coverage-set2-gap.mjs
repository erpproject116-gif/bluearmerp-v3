import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const csvPath = path.join(root, "docs/uiux/coverage.csv");
const webSrc = path.join(root, "web/src");

const designIds = new Set([
  ...Array.from({ length: 28 }, (_, i) => `A${String(i + 1).padStart(2, "0")}`),
  ...Array.from({ length: 11 }, (_, i) => `A${String(i + 31).padStart(2, "0")}`),
  "A41",
  ...Array.from({ length: 25 }, (_, i) => `A${String(i + 43).padStart(2, "0")}`),
  "A88",
]);

function rowDesignIds(line) {
  const m = line.match(/,"((?:A\d+(?:\s+A\d+)*))"/);
  if (!m) return [];
  return m[1].split(/\s+/).filter(Boolean);
}

function componentPath(line) {
  const m = line.match(/,"(web\/src\/[^"]+)"/);
  return m ? path.join(root, m[1].replace(/\//g, path.sep)) : null;
}

function hasSimpleGate(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return false;
  const text = fs.readFileSync(filePath, "utf8");
  return text.includes("SimpleGate");
}

const lines = fs.readFileSync(csvPath, "utf8").split(/\r?\n/).filter(Boolean);
const header = lines[0];
const out = [header];
let updated = 0;

for (const line of lines.slice(1)) {
  const ids = rowDesignIds(line);
  if (!ids.some((id) => designIds.has(id))) {
    out.push(line);
    continue;
  }
  const parts = line.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g) ?? [line];
  while (parts.length < 28) parts.push("");
  const comp = componentPath(line);
  const gated = hasSimpleGate(comp);
  if (gated) {
    const partial =
      comp &&
      (line.includes("ApprovalsQueue") ||
        line.includes("PartnersPage") ||
        line.includes("CrmClientDetail") ||
        line.includes("SalesHubPage") ||
        line.includes("DashboardPage"));
    parts[26] = partial ? '"simple-partial"' : '"simple-done"';
    parts[27] = '"uiux/simple-mode-pixel"';
    updated++;
  } else {
    parts[26] = '""';
    parts[27] = '""';
  }
  out.push(parts.join(","));
}

fs.writeFileSync(csvPath, `${out.join("\n")}\n`);
console.log(`Patched ${updated} gated rows in coverage.csv (${designIds.size} design IDs in scope).`);