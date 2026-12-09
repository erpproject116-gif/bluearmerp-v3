import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@solidjs/testing-library";
import type { MeData } from "./auth-context";

vi.stubEnv("VITE_BOOKING_CTA_ENABLED", "false");
vi.stubEnv("VITE_BOOKING_URL", "");

const authState = vi.hoisted(() => ({
  me: null as MeData | null,
  refresh: vi.fn(),
}));

vi.mock("./auth-context", () => ({
  useAuth: () => authState,
  hasPermission: () => true,
}));

vi.mock("@solidjs/router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@solidjs/router")>();
  return {
    ...actual,
    A: (props: { href: string; children: unknown }) => <a href={props.href}>{props.children as string}</a>,
    useNavigate: () => () => undefined,
    useLocation: () => ({ pathname: "/app/dashboard" }),
  };
});

import { DemoBookBar } from "./DemoBookBar";
import { EntitlementBanner } from "./EntitlementBanner";
import { BookCtaLink } from "./BookCtaLink";

function blockedDemoMe(): MeData {
  return {
    user: { id: 1, email: "d@demo.com", full_name: "Demo" },
    tenant: { id: 2, company_name: "Demo", company_code: "DEMO-x", status: "active", is_demo: true },
    entitlement: { plan_kind: "demo", write_blocked: true, days_remaining: 0 },
    enabled_module_codes: [],
  } as MeData;
}

describe("booking UI hidden when flag off", () => {
  beforeEach(() => {
    authState.me = blockedDemoMe();
  });

  it("does not render DemoBookBar", () => {
    const { container } = render(() => <DemoBookBar />);
    expect(container.textContent?.toLowerCase() ?? "").not.toMatch(/consultation|book a free/);
  });

  it("does not render BookCtaLink", () => {
    const { container } = render(() => <BookCtaLink />);
    expect(container.querySelector("a")).toBeNull();
  });

  it("shows expiry screen without booking on EntitlementBanner", () => {
    render(() => <EntitlementBanner />);
    expect(screen.getByText(/practice store has closed/i)).toBeInTheDocument();
    expect(screen.queryByText(/consultation/i)).toBeNull();
    expect(screen.queryByText(/^Book/i)).toBeNull();
  });
});