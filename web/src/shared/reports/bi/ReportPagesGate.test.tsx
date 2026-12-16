import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@solidjs/testing-library";

const { bindUiMode, simpleReportsEnabled } = vi.hoisted(() => ({
  bindUiMode: vi.fn(),
  simpleReportsEnabled: vi.fn(() => true),
}));

vi.mock("../../api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../api")>();
  return {
    ...actual,
    apiFetch: vi.fn(async () => ({
      ok: true,
      status: 200,
      success: true,
      data: { simple_view_enabled: false, simple_reports_enabled: true },
    })),
    getSupabase: vi.fn(async () => ({
      auth: {
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      },
    })),
  };
});

vi.mock("../../uiMode", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../uiMode")>();
  return {
    ...actual,
    bindUiMode,
    simpleReportsEnabled,
  };
});

vi.mock("../../auth-context", () => ({
  useAuth: () => ({
    me: { user: { id: 9 }, tenant: { id: 3 }, active_tenant_id: 3 },
  }),
}));

import { ReportPagesGate } from "./ReportPagesGate";

describe("ReportPagesGate", () => {
  beforeEach(() => {
    bindUiMode.mockClear();
    simpleReportsEnabled.mockReset();
    simpleReportsEnabled.mockReturnValue(true);
  });

  it("binds ui mode and shows children when reports toggle is ON", () => {
    render(() => (
      <ReportPagesGate>
        <div data-testid="new">new chrome</div>
      </ReportPagesGate>
    ));
    expect(screen.getByTestId("new")).toBeTruthy();
    expect(bindUiMode).toHaveBeenCalledWith(3, 9);
  });

  it("shows fallback when reports toggle is OFF", () => {
    simpleReportsEnabled.mockReturnValue(false);
    render(() => (
      <ReportPagesGate fallback={<div data-testid="classic">classic</div>}>
        <div data-testid="new">new chrome</div>
      </ReportPagesGate>
    ));
    expect(screen.getByTestId("classic")).toBeTruthy();
    expect(screen.queryByTestId("new")).toBeNull();
    expect(bindUiMode).toHaveBeenCalledWith(3, 9);
  });
});
