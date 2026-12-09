import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

describe("bookingCtaVisible", () => {
  const env = import.meta.env;

  beforeEach(() => {
    vi.stubEnv("VITE_BOOKING_CTA_ENABLED", "false");
    vi.stubEnv("VITE_BOOKING_URL", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is hidden when flag is off", async () => {
    const { bookingCtaVisible } = await import("./bookingCta");
    expect(bookingCtaVisible()).toBe(false);
  });

  it("is hidden when flag on but URL empty", async () => {
    vi.stubEnv("VITE_BOOKING_CTA_ENABLED", "true");
    vi.stubEnv("VITE_BOOKING_URL", "");
    vi.resetModules();
    const { bookingCtaVisible } = await import("./bookingCta");
    expect(bookingCtaVisible()).toBe(false);
  });

  it("is hidden for http URLs", async () => {
    vi.stubEnv("VITE_BOOKING_CTA_ENABLED", "true");
    vi.stubEnv("VITE_BOOKING_URL", "http://example.com/book");
    vi.resetModules();
    const { bookingCtaVisible } = await import("./bookingCta");
    expect(bookingCtaVisible()).toBe(false);
  });

  it("is visible for https URLs when enabled", async () => {
    vi.stubEnv("VITE_BOOKING_CTA_ENABLED", "true");
    vi.stubEnv("VITE_BOOKING_URL", "https://example.com/book");
    vi.resetModules();
    const { bookingCtaVisible } = await import("./bookingCta");
    expect(bookingCtaVisible()).toBe(true);
  });
});