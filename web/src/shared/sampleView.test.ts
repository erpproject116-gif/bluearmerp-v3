import { describe, expect, it, beforeEach } from "vitest";
import { getSampleViewMode, resetSampleViewMode, setSampleViewMode } from "./sampleView";

describe("sampleView store", () => {
  beforeEach(() => {
    resetSampleViewMode();
  });

  it("defaults to real", () => {
    expect(getSampleViewMode()).toBe("real");
  });

  it("persists sample in sessionStorage", () => {
    setSampleViewMode("sample");
    expect(getSampleViewMode()).toBe("sample");
  });
});