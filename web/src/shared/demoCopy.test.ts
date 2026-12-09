import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { demoCopy } from "./demoCopy";

const BANNED =
  /tenant|trusted by|\bGL\b|AP\/AR|order-to-cash|\bBIR\b|\bCAS\b|\bEIS\b|compliant|clients|₱|per month/i;

function allStrings(obj: unknown, out: string[] = []): string[] {
  if (typeof obj === "string") {
    out.push(obj);
    return out;
  }
  if (obj && typeof obj === "object") {
    for (const v of Object.values(obj as Record<string, unknown>)) allStrings(v, out);
  }
  return out;
}

describe("demoCopy lint (P08)", () => {
  it("has no banned marketing or jargon in demo strings", () => {
    for (const s of allStrings(demoCopy)) {
      expect(s).not.toMatch(BANNED);
    }
  });

  it("fails when a banned string is added", () => {
    const bad = "Trusted by growing businesses";
    expect(bad).toMatch(BANNED);
  });
});

describe("demoCopy Taglish review gate", () => {
  it("every tl line has reviewed or needs review marker in source", () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const src = readFileSync(join(dir, "demoCopy.ts"), "utf8");
    const lines = src.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].includes("tl:")) continue;
      const window = lines.slice(i, Math.min(i + 3, lines.length)).join("\n");
      expect(window).toMatch(/\/\/ reviewed:|\/\/ needs review/);
    }
  });
});