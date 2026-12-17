#!/usr/bin/env node
// Fails if the branch touches the existing navigation / shell (owner decision 10 Dec 2026: keep sidebar + header as-is).
// Usage (from web/):
//   node scripts/check-nav-unchanged.mjs
//   node scripts/check-nav-unchanged.mjs --base 880b6731
//   node scripts/check-nav-unchanged.mjs 880b6731
import { execSync } from "node:child_process";

function resolveBase(argv) {
  const args = argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--base" && args[i + 1]) return args[i + 1];
    if (args[i].startsWith("--base=")) return args[i].slice("--base=".length);
  }
  if (args[0] && !args[0].startsWith("-")) return args[0];
  try {
    return execSync("git merge-base HEAD origin/main", { encoding: "utf8" }).trim() || "origin/main";
  } catch {
    return "origin/main";
  }
}

const base = resolveBase(process.argv);
const PROTECTED = [
  /^web\/src\/shell\//, /^web\/src\/App\.tsx$/, /^web\/src\/routes\//, /^web\/src\/branding-shell\.css$/,
  /^web\/src\/theme\.css$/, /^web\/src\/theme-dark-compat\.css$/, /^web\/src\/index\.css$/, /^web\/src\/App\.css$/,
  /^web\/src\/shared\/branding\//, /^web\/src\/shared\/ModuleAccessGate\.tsx$/, /^web\/src\/shared\/auth-context\.tsx$/,
  /^web\/src\/shared\/moduleAccess\.ts$/, /^web\/src\/shared\/permissionCodes\.ts$/,
  /^web\/vite\.config\.ts$/, /^web\/index\.html$/,
];
const root = execSync("git rev-parse --show-toplevel").toString().trim();
const changed = execSync(`git diff --name-only ${base}...HEAD`, { cwd: root }).toString().split("\n").filter(Boolean);
const staged = execSync("git diff --name-only HEAD", { cwd: root }).toString().split("\n").filter(Boolean);
const hits = [...new Set([...changed, ...staged])].filter((f) => PROTECTED.some((re) => re.test(f)));
if (hits.length) {
  console.error("Navigation/shell files must not change (keep sidebar + header as-is):\n" + hits.map((h) => "  - " + h).join("\n"));
  process.exit(1);
}
console.log(`check-nav-unchanged: OK (${changed.length} files changed vs ${base}, none protected)`);
