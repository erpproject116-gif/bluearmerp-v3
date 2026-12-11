#!/usr/bin/env node
// Fails if the branch touches the existing navigation / shell (owner decision 10 Dec 2026: keep sidebar + header as-is).
// Usage (from web/): node scripts/check-nav-unchanged.mjs [baseRef=origin/main]
import { execSync } from "node:child_process";
const base = process.argv[2] || "origin/main";
const PROTECTED = [
  /^web\/src\/shell\//, /^web\/src\/App\.tsx$/, /^web\/src\/routes\//, /^web\/src\/branding-shell\.css$/,
  /^web\/src\/theme\.css$/, /^web\/src\/theme-dark-compat\.css$/, /^web\/src\/index\.css$/, /^web\/src\/App\.css$/,
  /^web\/src\/shared\/branding\//, /^web\/src\/shared\/ModuleAccessGate\.tsx$/, /^web\/src\/shared\/auth-context\.tsx$/,
  /^web\/src\/shared\/moduleAccess\.ts$/, /^web\/src\/shared\/permissionCodes\.ts$/,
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
