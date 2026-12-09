import { describe, expect, it } from "vitest";
import type { MeData } from "./auth-context";
import { resolvePrimaryNudge } from "./resolvePrimaryNudge";

function baseMe(overrides: Partial<MeData> = {}): MeData {
  return {
    user: { id: 1, email: "a@b.com", full_name: "Test", is_tenant_owner: true },
    tenant: { id: 1, company_name: "Co", company_code: "co", status: "active" },
    enabled_module_codes: [],
    ...overrides,
  } as MeData;
}

describe("resolvePrimaryNudge", () => {
  it("returns none for demo tenants", () => {
    const me = baseMe({
      tenant: { id: 1, company_name: "Demo", company_code: "demo", status: "active", is_demo: true },
    });
    expect(
      resolvePrimaryNudge({
        me,
        setup: { required_complete: false, show_setup_banner: true, percent: 10, ready: false, steps: [] },
        onboarding: { show_setup_checklist: true },
        pathname: "/app/inventory/items",
      }),
    ).toBe("none");
  });

  it("still surfaces setup nudge for non-demo when foundation incomplete", () => {
    const me = baseMe();
    expect(
      resolvePrimaryNudge({
        me,
        setup: { required_complete: false, show_setup_banner: true, percent: 10, ready: false, steps: [] },
        onboarding: { show_setup_checklist: true },
        pathname: "/app/inventory/items",
      }),
    ).toBe("setup");
  });
});