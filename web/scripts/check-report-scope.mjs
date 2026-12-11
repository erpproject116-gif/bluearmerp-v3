#!/usr/bin/env node
// Report-pages fix: fails if the branch changes any file outside report-pages-fix/allowlist.json.
// Usage (from web/): node scripts/check-report-scope.mjs <path-to-allowlist.json> [baseRef=origin/main]
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
const [listPath, base = "origin/main"] = process.argv.slice(2);
if (!listPath) { console.error("usage: check-report-scope.mjs <allowlist.json> [base]"); process.exit(2); }
const A = JSON.parse(readFileSync(listPath, "utf8"));
const root = execSync("git rev-parse --show-toplevel").toString().trim();
const changed = [...new Set([
  ...execSync(`git diff --name-only ${base}...HEAD`, { cwd: root }).toString().split("\n"),
  ...execSync("git diff --name-only HEAD", { cwd: root }).toString().split("\n"),
  ...execSync("git ls-files --others --exclude-standard", { cwd: root }).toString().split("\n"),
])].filter(Boolean);
const allowed = (f) => backend(f) || oneLine.includes(f) || A.edit.includes(f) || A.shared_edit.includes(f) || (A.master_switch_host || []).some((h) => h.file === f) || A.new_globs.some((g) => (g.endsWith("/") ? f.startsWith(g) : f === g));
const backend = (f) => (A.backend_new || []).some((g) => (g.endsWith("/") ? f.startsWith(g) : f === g));
const oneLine = A.backend_changed_one_line || [];
const prot = (f) => !backend(f) && !oneLine.includes(f) && A.protected.some((p) => (p.endsWith("/**") ? f.startsWith(p.slice(0, -2)) : f === p));
const bad = changed.filter((f) => prot(f) || !allowed(f));
if (changed.includes("web/package.json")) {
  const diff = execSync(`git diff ${base}...HEAD -- web/package.json`, { cwd: root }).toString();
  const lines = diff.split("\n").filter((l) => /^[+-](?![+-])/.test(l));
  if (lines.some((l) => !/"check:(nav|report-scope)"/.test(l) && l.trim() !== "+" && l.trim() !== "-" && !/^[+-]\s*[},]?\s*$/.test(l)))
    bad.push("web/package.json (only the check:nav and check:report-scope scripts may be added)");
}

// §C3 narrow exception: api/cmd/server/main.go may only gain the uiprefs route registration (+ its import).
for (const f of oneLine) {
  if (!changed.includes(f)) continue;
  // Two calls: cmd.exe does not treat ";" as a command separator, so a single string hid the working-tree diff on Windows.
  const diff = [
    execSync(`git diff ${base}...HEAD -- ${f}`, { cwd: root }).toString(),
    execSync(`git diff HEAD -- ${f}`, { cwd: root }).toString(),
  ].join("\n").replace(/\r/g, "");
  const lines = diff.split("\n").filter((l) => /^[+-](?![+-])/.test(l));
  const ok = (l) => {
    if (l[0] === "-") return false;
    const body = l.slice(1).trim();
    return /uiprefs\.RegisterRoutes\(protected, pool\)/.test(body) || /"[^"]*\/internal\/platform\/uiprefs"$/.test(body);
  };
  if (lines.length === 0 || !lines.some((l) => /uiprefs\.RegisterRoutes/.test(l)) || !lines.every(ok))
    bad.push(`${f} (§C3 allows only one added line uiprefs.RegisterRoutes(protected, pool) and its import)`);
}
if (bad.length) { console.error("Outside the report-pages allowlist:\n" + bad.map((b) => "  - " + b).join("\n")); process.exit(1); }
console.log(`check-report-scope: OK (${changed.length} files, all allowlisted)`);
