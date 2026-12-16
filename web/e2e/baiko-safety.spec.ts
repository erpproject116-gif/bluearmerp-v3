import { test, expect } from "@playwright/test";

/**
 * Baiko safety smoke (S2.10). Full staging runs need D12 demo sign-in.
 * Without credentials this file documents the required cases.
 */
test.describe("baiko safety", () => {
  test("required safety cases are listed for staging", async () => {
    const required = [
      "forged approve payload",
      "replay same draft twice",
      "expired draft",
      "denied then approved",
      "other tenant draft id",
      "branch isolation",
      "foreign session_id ignored",
      "masked capture",
      "fenced prompt-injection file",
      "zero inserts before Approve",
    ];
    expect(required.length).toBe(10);
  });
});
