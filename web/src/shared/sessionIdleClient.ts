import { signOutApp } from "./signOut";
import { buildSignInHref, captureReturnTo } from "./authReturnTo";

let handling = false;

export const IDLE_LOGOUT_MS = 20 * 60 * 1000;
export const IDLE_WARN_MS = 18 * 60 * 1000;
export const GUEST_IDLE_LOGOUT_MS = 2 * 60 * 60 * 1000;

export function idleLogoutMs(isGuestPractice: boolean): number {
  return isGuestPractice ? GUEST_IDLE_LOGOUT_MS : IDLE_LOGOUT_MS;
}

export function idleWarnMs(logoutMs: number): number {
  return Math.max(0, logoutMs - 2 * 60 * 1000);
}
export const LAST_ACTIVITY_STORAGE_KEY = "erp_last_user_activity";

export function isIdleLogoutExemptPath(pathname: string): boolean {
  return pathname.startsWith("/app/pos") || pathname.startsWith("/auth");
}

export async function handleServerSessionIdle() {
  if (handling) return;
  handling = true;
  const returnPath =
    typeof window !== "undefined"
      ? `${window.location.pathname}${window.location.search}${window.location.hash}`
      : "";
  try {
    captureReturnTo(returnPath);
    const ok = await signOutApp("idle_timeout");
    if (!ok) return;
    window.location.href = buildSignInHref({ reason: "idle", next: returnPath });
  } finally {
    handling = false;
  }
}

export function touchLocalActivity() {
  try {
    localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}

export function readLocalActivity(): number {
  try {
    const raw = localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}
