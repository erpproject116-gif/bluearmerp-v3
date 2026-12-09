import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@solidjs/testing-library";
import type { MeData } from "./auth-context";

const authState = vi.hoisted(() => ({
  me: null as MeData | null,
  refresh: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("./auth-context", () => ({
  useAuth: () => authState,
}));

vi.mock("./api", () => ({
  apiFetch: vi.fn().mockResolvedValue({ success: true }),
}));

import { DemoReadyCard } from "./DemoReadyCard";

function demoMe(status: "running" | "done" | "failed"): MeData {
  return {
    user: { id: 1, email: "d@demo.com", full_name: "Demo" },
    tenant: {
      id: 2,
      company_name: "Demo",
      company_code: "demo",
      status: "active",
      is_demo: true,
      demo_seed_status: status,
    },
    enabled_module_codes: [],
  } as MeData;
}

describe("DemoReadyCard", () => {
  beforeEach(() => {
    authState.me = null;
    authState.refresh.mockClear();
  });

  it("renders running state", () => {
    authState.me = demoMe("running");
    render(() => <DemoReadyCard />);
    expect(screen.getByText(/Loading sample data/i)).toBeInTheDocument();
  });

  it("renders done state", () => {
    authState.me = demoMe("done");
    render(() => <DemoReadyCard />);
    expect(screen.getByText(/Sample data is ready/i)).toBeInTheDocument();
  });

  it("renders failed state with retry", () => {
    authState.me = demoMe("failed");
    render(() => <DemoReadyCard />);
    expect(screen.getByText(/did not finish loading/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Try again/i })).toBeInTheDocument();
  });
});