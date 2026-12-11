import { createSignal } from "solid-js";
import { apiFetch, getSupabase } from "./api";

const KEY = "bluearm.uiMode.simpleViewEnabled";

const [enabled, setEnabled] = createSignal(false);

let generation = 0;
let serverValue = false;
let boundKey = "";
let watchInstalled = false;

/** True only when this user has turned Simple view on. Missing or error means OFF. */
export function simpleViewEnabled(): boolean {
  return enabled();
}

export function uiModeStorageKey(tenantId: number | string, userId: number | string): string {
  return `${KEY}:${tenantId}:${userId}`;
}

function readCache(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeCache(key: string, on: boolean) {
  try {
    localStorage.setItem(key, on ? "1" : "0");
  } catch {
    /* private mode */
  }
}

function clearCache(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* private mode */
  }
}

/** Drop the in-memory flag. Per-user caches stay, keyed by tenant and user. */
export function clearUiModeSignal() {
  generation += 1;
  serverValue = false;
  boundKey = "";
  setEnabled(false);
}

/**
 * First paint uses this browser's cache. Then GET replaces it. Server wins.
 * Offline with no cache stays OFF.
 */
export function bindUiMode(tenantId: number, userId: number) {
  installUiModeSessionWatch();
  const key = uiModeStorageKey(tenantId, userId);
  if (boundKey !== key) {
    boundKey = key;
    const cached = readCache(key);
    serverValue = cached;
    setEnabled(cached);
  }
  void refreshFromServer();
}

async function refreshFromServer() {
  const key = boundKey;
  const gen = ++generation;
  let res: Awaited<ReturnType<typeof apiFetch<{ simple_view_enabled?: unknown }>>>;
  try {
    res = await apiFetch<{ simple_view_enabled?: unknown }>(
      "/api/v1/users/me/ui-preferences",
      { method: "GET" },
      { silent: true, background: true },
    );
  } catch {
    return;
  }
  if (gen !== generation || key !== boundKey || !key) return;
  if (!res.ok || res.data?.simple_view_enabled !== true) {
    serverValue = false;
    setEnabled(false);
    clearCache(key);
    return;
  }
  serverValue = true;
  setEnabled(true);
  writeCache(key, true);
}

/**
 * Last PATCH the server accepts wins. A failed save reverts to the last server value.
 * Out-of-order responses are ignored.
 */
export async function setSimpleViewEnabled(on: boolean): Promise<{ ok: boolean }> {
  const key = boundKey;
  const gen = ++generation;
  const prev = serverValue;
  setEnabled(on);
  if (key) writeCache(key, on);
  try {
    const res = await apiFetch<{ simple_view_enabled?: boolean }>(
      "/api/v1/users/me/ui-preferences",
      { method: "PATCH", body: JSON.stringify({ simple_view_enabled: on }) },
      { silent: true },
    );
    if (gen !== generation) return { ok: Boolean(res.ok) };
    if (!res.ok || res.data?.simple_view_enabled !== on) {
      serverValue = prev;
      setEnabled(prev);
      if (key) writeCache(key, prev);
      return { ok: false };
    }
    serverValue = on;
    if (key) writeCache(key, on);
    return { ok: true };
  } catch {
    if (gen === generation) {
      serverValue = prev;
      setEnabled(prev);
      if (key) writeCache(key, prev);
    }
    return { ok: false };
  }
}

/** Sign-out clears the signal. A visible tab refetches so another device can win. */
export function installUiModeSessionWatch() {
  if (watchInstalled || typeof window === "undefined") return;
  watchInstalled = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && boundKey) void refreshFromServer();
  });
  void getSupabase()
    .then((client) => {
      client.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") clearUiModeSignal();
      });
    })
    .catch(() => {
      /* no auth client in tests or before config */
    });
}
