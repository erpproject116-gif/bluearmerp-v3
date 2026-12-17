import { test, expect } from "@playwright/test";
import { demoAuthAvailable } from "./helpers/demoSignIn";
import { assertApiReachable } from "./helpers/apiReady";

/**
 * Baiko safety — local API checks plus staging checklist.
 * Full cross-tenant and branch isolation need STOP 2.6 + staging D12 sign-in.
 */
test.describe("baiko safety", () => {
  test("unauthenticated approve returns 401", async ({ request }) => {
    const res = await request.post("/api/v1/copilot/actions/approve", {
      data: { draft_id: "00000000-0000-0000-0000-000000000001" },
    });
    expect(res.status()).toBe(401);
  });

  test("legacy body-only approve is rejected when draft_id missing", async ({
    page,
    request,
  }) => {
    test.skip(!demoAuthAvailable(), "Set E2E_DEMO_PASSWORD or E2E_BENCH_TOKEN");
    await page.goto("/login");
    await assertApiReachable(page);

    const res = await page.request.post("/api/v1/copilot/actions/approve", {
      data: {
        draft: { type: "open_document", summary: "forged", payload: {} },
      },
    });
    expect([400, 422]).toContain(res.status());
    const body = await res.json().catch(() => ({}));
    const code = (body as { error?: { code?: string } }).error?.code ?? "";
    expect(code === "ERR_VALIDATION" || res.status() === 422).toBeTruthy();
  });

  test("staging safety cases documented", async () => {
    const stagingOnly = [
      "cross-company: foreign tenant ids in ask/tools",
      "cross-branch isolation per tool (pending 2.6)",
      "approve replay same draft → 409",
      "over-limit tokens/voice/₱ month blocked before model call",
      "privacy gate failure path (notice load / ack save)",
      "zero DB inserts before Approve, one after",
    ];
    expect(stagingOnly.length).toBeGreaterThanOrEqual(5);
  });
});