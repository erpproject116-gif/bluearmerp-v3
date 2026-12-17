import { describe, expect, it } from "vitest";
import { shouldForceSharedSessionsOpen } from "./CopilotWorkspacePage";
import { phoneStarterChips } from "./baikoPhoneChips";

describe("CopilotWorkspacePage phone rules", () => {
  it("does not force shared sessionsOpen on full page mount", () => {
    expect(shouldForceSharedSessionsOpen()).toBe(false);
  });

  it("offers 4–6 phone starter chips", () => {
    const chips = phoneStarterChips();
    expect(chips.length).toBeGreaterThanOrEqual(4);
    expect(chips.length).toBeLessThanOrEqual(6);
  });
});
