import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const csvPath = path.join(root, "docs/uiux/coverage.csv");
const designs = new Set([
  "A25", "A59", "A62", "A26", "A27", "A28", "A57", "A58", "A61", "A31", "A32", "A33", "A34", "A35", "A36", "A88",
  "A45", "A46", "A60", "A66", "A47", "A48", "A49", "A67", "A50", "A52", "A55", "A56",
]);

const lines = fs.readFileSync(csvPath, "utf8").split(/\r?\n/).filter(Boolean);
const header = lines[0];
const out = [header];
let touched = 0;

for (const line of lines.slice(1)) {
  const hit = [...designs].some((d) => line.includes(`"${d}"`) || line.includes(`${d} `));
  if (!hit) {
    out.push(line);
    continue;
  }
  const parts = line.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g) ?? [line];
  while (parts.length < 28) parts.push("");
  parts[26] = '"done"';
  parts[27] = '"uiux/simple-mode-pixel"';
  out.push(parts.join(","));
  touched++;
}

fs.writeFileSync(csvPath, `${out.join("\n")}\n`);
console.log(`Updated ${touched} coverage rows for Set 2 designs.`);