import { createSignal } from "solid-js";
import { apiFetch, getSupabase } from "./api";

const VIEW_KEY = "bluearm.uiMode.simpleViewEnabled";
const REPORTS_KEY = "bluearm.uiMode.simpleReportsEnabled";

const [viewEnabled, setViewEnabled] = createSignal(false);
const [reportsEnabled, setReportsEnabled] = createSignal(true);

let generation = 0;
let serverView = false;
let serverReports = true;
let boundViewKey = "";
let boundReportsKey = "";
let watchInstalled = false;

type PrefsPayload = {
  simple_view_enabled?: unknown;
  simple_reports_enabled?: unknown;
};

/** True only when this user has turned Simple view on. Missing or error means OFF. */
export function simpleViewEnabled(): boolean {
  return viewEnabled();
}

/**
 * True when new report pages are enabled. Default ON.
 * Only the literal false (cache or server) means OFF.
 */
export function simpleReportsEnabled(): boolean {
  return reportsEnabled();
}

export function uiModeStorageKey(tenantId: number | string, userId: number | string): string {
  return `${VIEW_KEY}:${tenantId}:${userId}`;
}

export function uiModeReportsStorageKey(tenantId: number | string, userId: number | string): string {
  return `${REPORTS_KEY}:${tenantId}:${userId}`;
}

function readViewCache(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

/** Missing cache → ON. Only literal "0" means OFF. */
function readReportsCache(key: string): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return true;
    return raw !== "0";
  } catch {
    return true;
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

/** Drop in-memory flags. Per-user caches stay, keyed by tenant and user. */
export function clearUiModeSignal() {
  generation += 1;
  serverView = false;
  serverReports = true;
  boundViewKey = "";
  boundReportsKey = "";
  setViewEnabled(false);
  setReportsEnabled(true);
}

/**
 * First paint uses this browser's cache. Then GET replaces it. Server wins.
 * View: offline with no cache stays OFF.
 * Reports: offline with no cache stays ON.
 *
 * Same tenant+user: do not re-GET. Demo seed polling refreshes /auth/me every few
 * seconds; remounting SimpleGate would otherwise race a just-saved toggle and
 * snap Simple back OFF.
 */
export function bindUiMode(tenantId: number, userId: number) {
  installUiModeSessionWatch();
  const viewKey = uiModeStorageKey(tenantId, userId);
  const reportsKey = uiModeReportsStorageKey(tenantId, userId);
  if (boundViewKey === viewKey && boundReportsKey === reportsKey) {
    return;
  }
  boundViewKey = viewKey;
  boundReportsKey = reportsKey;
  const cachedView = readViewCache(viewKey);
  const cachedReports = readReportsCache(reportsKey);
  serverView = cachedView;
  serverReports = cachedReports;
  setViewEnabled(cachedView);
  setReportsEnabled(cachedReports);
  void refreshFromServer();
}

async function refreshFromServer() {
  const viewKey = boundViewKey;
  const reportsKey = boundReportsKey;
  const gen = ++generation;
  let res: Awaited<ReturnType<typeof apiFetch<PrefsPayload>>>;
  try {
    res = await apiFetch<PrefsPayload>(
      "/api/v1/users/me/ui-preferences",
      { method: "GET" },
      { silent: true, background: true },
    );
  } catch {
    return;
  }
  if (gen !== generation || viewKey !== boundViewKey || !viewKey) return;
  if (!res.ok) {
    serverView = false;
    serverReports = true;
    setViewEnabled(false);
    setReportsEnabled(true);
    clearCache(viewKey);
    if (reportsKey) clearCache(reportsKey);
    return;
  }
  const viewOn = res.data?.simple_view_enabled === true;
  // Missing field → ON (default). Only literal false means OFF.
  const reportsOn = res.data?.simple_reports_enabled !== false;
  serverView = viewOn;
  serverReports = reportsOn;
  setViewEnabled(viewOn);
  setReportsEnabled(reportsOn);
  if (viewOn) writeCache(viewKey, true);
  else clearCache(viewKey);
  if (reportsKey) writeCache(reportsKey, reportsOn);
}

/**
 * Last PATCH the server accepts wins. A failed save reverts to the last server value.
 * Out-of-order responses are ignored.
 */
export async function setSimpleViewEnabled(on: boolean): Promise<{ ok: boolean }> {
  const viewKey = boundViewKey;
  const gen = ++generation;
  const prev = serverView;
  setViewEnabled(on);
  if (viewKey) writeCache(viewKey, on);
  try {
    const res = await apiFetch<PrefsPayload>(
      "/api/v1/users/me/ui-preferences",
      { method: "PATCH", body: JSON.stringify({ simple_view_enabled: on }) },
      { silent: true },
    );
    if (gen !== generation) return { ok: Boolean(res.ok) };
    if (!res.ok || res.data?.simple_view_enabled !== on) {
      serverView = prev;
      setViewEnabled(prev);
      if (viewKey) writeCache(viewKey, prev);
      return { ok: false };
    }
    serverView = on;
    if (viewKey) writeCache(viewKey, on);
    // Keep reports signal in sync if server returned both.
    if (typeof res.data?.simple_reports_enabled === "boolean") {
      serverReports = res.data.simple_reports_enabled;
      setReportsEnabled(res.data.simple_reports_enabled);
      if (boundReportsKey) writeCache(boundReportsKey, res.data.simple_reports_enabled);
    }
    return { ok: true };
  } catch {
    if (gen === generation) {
      serverView = prev;
      setViewEnabled(prev);
      if (viewKey) writeCache(viewKey, prev);
    }
    return { ok: false };
  }
}

/** Independent of Simple view. Default ON; only literal false turns new report pages off. */
export async function setSimpleReportsEnabled(on: boolean): Promise<{ ok: boolean }> {
  const reportsKey = boundReportsKey;
  const gen = ++generation;
  const prev = serverReports;
  setReportsEnabled(on);
  if (reportsKey) writeCache(reportsKey, on);
  try {
    const res = await apiFetch<PrefsPayload>(
      "/api/v1/users/me/ui-preferences",
      { method: "PATCH", body: JSON.stringify({ simple_reports_enabled: on }) },
      { silent: true },
    );
    if (gen !== generation) return { ok: Boolean(res.ok) };
    if (!res.ok || res.data?.simple_reports_enabled !== on) {
      serverReports = prev;
      setReportsEnabled(prev);
      if (reportsKey) writeCache(reportsKey, prev);
      return { ok: false };
    }
    serverReports = on;
    if (reportsKey) writeCache(reportsKey, on);
    if (typeof res.data?.simple_view_enabled === "boolean") {
      serverView = res.data.simple_view_enabled;
      setViewEnabled(res.data.simple_view_enabled);
      if (boundViewKey) writeCache(boundViewKey, res.data.simple_view_enabled);
    }
    return { ok: true };
  } catch {
    if (gen === generation) {
      serverReports = prev;
      setReportsEnabled(prev);
      if (reportsKey) writeCache(reportsKey, prev);
    }
    return { ok: false };
  }
}

/** Sign-out clears signals. A visible tab refetches so another device can win. */
export function installUiModeSessionWatch() {
  if (watchInstalled || typeof window === "undefined") return;
  watchInstalled = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && boundViewKey) void refreshFromServer();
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
