import { describe, expect, it } from "vitest";
import type { BaikoChoice } from "./ChoiceChips";

describe("BaikoChoice chips shape", () => {
  it("keeps label and optional detail for screen readers", () => {
    const choices: BaikoChoice[] = [
      { token: "c:1", label: "SM Seaside", detail: "Cebu, last doc 2026-12-03" },
      { token: "c:2", label: "SM City Cebu Seaside" },
    ];
    expect(choices).toHaveLength(2);
    expect(choices[0].detail).toContain("Cebu");
  });
});
