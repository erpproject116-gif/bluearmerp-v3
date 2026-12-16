import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const modulesRoot = join(process.cwd(), "src/modules");

const allowBare: string[] = [
  // Shared opt-in / layout / tests live outside modules; modules must gate.
];

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx|ts)$/.test(name)) out.push(p);
  }
  return out;
}

describe("rpt-root gate guard", () => {
  it("fails if a module file uses rpt-root without simpleReportsEnabled or ReportPagesGate", () => {
    const offenders: string[] = [];
    for (const file of walk(modulesRoot)) {
      const rel = relative(modulesRoot, file).replace(/\\/g, "/");
      if (allowBare.includes(rel)) continue;
      const src = readFileSync(file, "utf8");
      if (!src.includes("rpt-root")) continue;
      const gated =
        src.includes("simpleReportsEnabled") ||
        src.includes("ReportPagesGate") ||
        src.includes("ReportPageLayout");
      if (!gated) offenders.push(rel);
    }
    expect(offenders, `ungated rpt-root in:\n${offenders.join("\n")}`).toEqual([]);
  });
});
