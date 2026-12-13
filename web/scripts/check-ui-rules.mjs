#!/usr/bin/env node
// Fails on one-off styles in changed (or given) files. Usage: node scripts/check-ui-rules.mjs [files...]
import { execSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
const RULES = [
  [/fixed\s+inset-0/, "hand-made overlay: use Modal/Drawer/BottomSheet/ConfirmDialog from web/src/ui"],
  [/<button[\s>]/, "raw <button>: use <Button>"],
  [/<table[\s>]/, "raw <table>: use <DataTable>/<CardList>"],
  [/<select[\s>]/, "raw <select>: use <Select>/<Combobox>"],
  [/\b(?:bg|text|border|ring|from|to|via|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/, "palette colour: use semantic tokens"],
  [/\b[a-z-]+-\[(?:\d|#)[^\]]*\]/, "arbitrary value: use tokens"],
  [/\b(?:window\.)?(?:confirm|alert|prompt)\(/, "native dialog: use ConfirmDialog/Toast"],
  [/from\s+["'](?:lucide-solid|lucide|@heroicons|react-icons|@fortawesome|@tabler\/icons)[^"']*["']/, "other icon package: use <Icon> from web/src/ui"],
];
// v1.1: icons + motion live only in web/src/ui/
const UI_ONLY = [
  [/<svg[\s>]/, "inline <svg>: use <Icon name=…> (add new icons to the registry)"],
  [/@keyframes\s/, "@keyframes outside web/src/ui/motion.css: use a named animation"],
  [/(?:animation|transition)(?:-duration)?\s*:[^;]*\b\d+(?:\.\d+)?m?s\b/, "raw duration: use --duration-* tokens"],
  [/cubic-bezier\(/, "raw easing: use --ease-* tokens"],
  [/\b(?:duration|ease|animate)-\[/, "arbitrary Tailwind motion value: use tokens"],
];
const OUTLINE = /outline-none/, FOCUS = /focus-visible:/;
let files = process.argv.slice(2);
if (!files.length) {
  const base = process.env.UI_RULES_BASE || "origin/main";
  files = execSync(`git diff --name-only ${base}... -- web/src`, { encoding: "utf8" }).split("\n").filter(Boolean).map((f) => f.replace(/^web\//, ""));
}
const allow = (f) => f.includes("/ui/") && f.endsWith("tokens.css"); // tokens file may define raw values
let bad = 0;
for (const f of files.filter((f) => /\.(tsx?|css)$/.test(f) && existsSync(f) && !allow(f))) {
  const lines = readFileSync(f, "utf8").split("\n");
  lines.forEach((line, i) => {
    if (line.includes("ui-rules-ignore")) return;
    if (f.includes("/ui/") && /<(button|table|select)[\s>]/.test(line)) return; // library internals may use native elements
    for (const [re, msg] of RULES) if (re.test(line)) { console.log(`${f}:${i + 1}: ${msg}`); bad++; }
    if (!f.includes("/ui/")) for (const [re, msg] of UI_ONLY) if (re.test(line)) { console.log(`${f}:${i + 1}: ${msg}`); bad++; }
    if (OUTLINE.test(line) && !FOCUS.test(line)) { console.log(`${f}:${i + 1}: outline-none without focus-visible`); bad++; }
  });
}
console.log(bad ? `${bad} UI rule violation(s)` : "UI rules: clean");
process.exit(bad ? 1 : 0);
