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
import {
  bindUiMode,
  clearUiModeSignal,
  setSimpleReportsEnabled,
  setSimpleViewEnabled,
  simpleReportsEnabled,
  simpleViewEnabled,
  uiModeReportsStorageKey,
  uiModeStorageKey,
} from "../../uiMode";

const fetchMock = apiFetch as unknown as ReturnType<typeof vi.fn>;

function ensureLocalStorage() {
  const store = new Map<string, string>();
  const fake = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, "localStorage", { value: fake, configurable: true });
}

beforeEach(() => {
  ensureLocalStorage();
  localStorage.clear();
  clearUiModeSignal();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    success: true,
    data: { simple_view_enabled: false, simple_reports_enabled: true },
  });
});

describe("uiMode", () => {
  it("starts with Simple OFF and New Report Pages ON", () => {
    expect(simpleViewEnabled()).toBe(false);
    expect(simpleReportsEnabled()).toBe(true);
  });

  it("lets the server turn a cached Simple ON back OFF", async () => {
    const key = uiModeStorageKey(4, 8);
    localStorage.setItem(key, "1");
    bindUiMode(4, 8);
    expect(simpleViewEnabled()).toBe(true);
    await vi.waitFor(() => expect(simpleViewEnabled()).toBe(false));
    expect(localStorage.getItem(key)).toBeNull();
  });

  it("keeps Simple cache when the network fails", async () => {
    const key = uiModeStorageKey(4, 9);
    localStorage.setItem(key, "1");
    fetchMock.mockRejectedValueOnce(new Error("ERR_NETWORK"));
    bindUiMode(4, 9);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await Promise.resolve();
    expect(simpleViewEnabled()).toBe(true);
    expect(localStorage.getItem(key)).toBe("1");
  });

  it("reverts Simple when save fails", async () => {
    bindUiMode(4, 10);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, success: false });
    const saved = await setSimpleViewEnabled(true);
    expect(saved.ok).toBe(false);
    expect(simpleViewEnabled()).toBe(false);
  });

  it("ignores an older Simple save that returns after a newer one", async () => {
    bindUiMode(4, 11);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    let releaseFirst: (value: unknown) => void = () => {};
    const first = new Promise((resolve) => {
      releaseFirst = resolve;
    });
    fetchMock.mockImplementationOnce(() => first);
    const older = setSimpleViewEnabled(true);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      success: true,
      data: { simple_view_enabled: false, simple_reports_enabled: true },
    });
    await setSimpleViewEnabled(false);
    releaseFirst({
      ok: true,
      status: 200,
      success: true,
      data: { simple_view_enabled: true, simple_reports_enabled: true },
    });
    await older;
    expect(simpleViewEnabled()).toBe(false);
  });

  it("clears signals on sign-out without deleting another user's cache", async () => {
    const key = uiModeStorageKey(4, 12);
    const reportsKey = uiModeReportsStorageKey(4, 12);
    localStorage.setItem(key, "1");
    localStorage.setItem(reportsKey, "0");
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      success: true,
      data: { simple_view_enabled: true, simple_reports_enabled: false },
    });
    bindUiMode(4, 12);
    await vi.waitFor(() => expect(simpleViewEnabled()).toBe(true));
    await vi.waitFor(() => expect(simpleReportsEnabled()).toBe(false));
    authEvents.at(-1)?.("SIGNED_OUT");
    expect(simpleViewEnabled()).toBe(false);
    expect(simpleReportsEnabled()).toBe(true);
    expect(localStorage.getItem(key)).toBe("1");
    expect(localStorage.getItem(reportsKey)).toBe("0");
  });

  it("treats missing reports cache as ON and only literal 0 as OFF", () => {
    bindUiMode(4, 13);
    expect(simpleReportsEnabled()).toBe(true);
    const reportsKey = uiModeReportsStorageKey(4, 14);
    localStorage.setItem(reportsKey, "0");
    clearUiModeSignal();
    bindUiMode(4, 14);
    expect(simpleReportsEnabled()).toBe(false);
  });

  it("toggles reports independently of Simple view", async () => {
    bindUiMode(4, 15);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      success: true,
      data: { simple_view_enabled: false, simple_reports_enabled: false },
    });
    const saved = await setSimpleReportsEnabled(false);
    expect(saved.ok).toBe(true);
    expect(simpleReportsEnabled()).toBe(false);
    expect(simpleViewEnabled()).toBe(false);
  });

  it("reverts reports when save fails", async () => {
    bindUiMode(4, 16);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, success: false });
    const saved = await setSimpleReportsEnabled(false);
    expect(saved.ok).toBe(false);
    expect(simpleReportsEnabled()).toBe(true);
  });

  it("does not re-GET when bindUiMode is called again for the same user (demo me polling)", async () => {
    bindUiMode(4, 17);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      success: true,
      data: { simple_view_enabled: true, simple_reports_enabled: true },
    });
    const saved = await setSimpleViewEnabled(true);
    expect(saved.ok).toBe(true);
    expect(simpleViewEnabled()).toBe(true);
    const callsAfterSave = fetchMock.mock.calls.length;
    // Simulate DemoReadyCard /auth/me refresh remounting SimpleGate.
    bindUiMode(4, 17);
    bindUiMode(4, 17);
    await Promise.resolve();
    expect(fetchMock.mock.calls.length).toBe(callsAfterSave);
    expect(simpleViewEnabled()).toBe(true);
  });
});
