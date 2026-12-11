import { beforeEach, describe, expect, it, vi } from "vitest";

const authEvents: Array<(event: string) => void> = [];

vi.mock("../../api", () => ({
  apiFetch: vi.fn(),
  getSupabase: vi.fn(async () => ({
    auth: {
      onAuthStateChange: (fn: (event: string) => void) => {
        authEvents.push(fn);
        return { data: { subscription: { unsubscribe() {} } } };
      },
    },
  })),
}));

import { apiFetch } from "../../api";
import { bindUiMode, clearUiModeSignal, setSimpleViewEnabled, simpleViewEnabled, uiModeStorageKey } from "../../uiMode";

const fetchMock = apiFetch as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  localStorage.clear();
  clearUiModeSignal();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true, status: 200, success: true, data: { simple_view_enabled: false } });
});

describe("uiMode", () => {
  it("starts OFF when nothing is stored", () => {
    expect(simpleViewEnabled()).toBe(false);
  });

  it("lets the server turn a cached ON back OFF", async () => {
    const key = uiModeStorageKey(4, 8);
    localStorage.setItem(key, "1");
    bindUiMode(4, 8);
    expect(simpleViewEnabled()).toBe(true);
    await vi.waitFor(() => expect(simpleViewEnabled()).toBe(false));
    expect(localStorage.getItem(key)).toBeNull();
  });

  it("keeps the cache when the network fails", async () => {
    const key = uiModeStorageKey(4, 9);
    localStorage.setItem(key, "1");
    fetchMock.mockRejectedValueOnce(new Error("ERR_NETWORK"));
    bindUiMode(4, 9);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await Promise.resolve();
    expect(simpleViewEnabled()).toBe(true);
    expect(localStorage.getItem(key)).toBe("1");
  });

  it("reverts the switch when save fails", async () => {
    bindUiMode(4, 10);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, success: false });
    const saved = await setSimpleViewEnabled(true);
    expect(saved.ok).toBe(false);
    expect(simpleViewEnabled()).toBe(false);
  });

  it("ignores an older save that returns after a newer one", async () => {
    bindUiMode(4, 11);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    let releaseFirst: (value: unknown) => void = () => {};
    const first = new Promise((resolve) => {
      releaseFirst = resolve;
    });
    fetchMock.mockImplementationOnce(() => first);
    const older = setSimpleViewEnabled(true);
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, success: true, data: { simple_view_enabled: false } });
    await setSimpleViewEnabled(false);
    releaseFirst({ ok: true, status: 200, success: true, data: { simple_view_enabled: true } });
    await older;
    expect(simpleViewEnabled()).toBe(false);
  });

  it("clears the signal on sign-out without deleting another user's cache", async () => {
    const key = uiModeStorageKey(4, 12);
    localStorage.setItem(key, "1");
    fetchMock.mockResolvedValue({ ok: true, status: 200, success: true, data: { simple_view_enabled: true } });
    bindUiMode(4, 12);
    await vi.waitFor(() => expect(simpleViewEnabled()).toBe(true));
    authEvents.at(-1)?.("SIGNED_OUT");
    expect(simpleViewEnabled()).toBe(false);
    expect(localStorage.getItem(key)).toBe("1");
  });
});
