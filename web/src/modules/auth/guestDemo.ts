import { apiFetch, getSupabase } from "../../shared/api";

export type GuestDemoStatus = {
  guest_demo_enabled: boolean;
  session_mode: "anonymous" | "server";
  turnstile_required: boolean;
};

export async function fetchGuestDemoStatus(): Promise<GuestDemoStatus | null> {
  const res = await apiFetch<GuestDemoStatus>("/api/v1/demo/guest/status", {}, { silent: true });
  if (!res.success || !res.data) return null;
  return res.data;
}

let turnstileLoader: Promise<void> | null = null;

export function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if ((window as TurnstileWindow).turnstile) return Promise.resolve();
  if (turnstileLoader) return turnstileLoader;
  turnstileLoader = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Turnstile script failed")), { once: true });
      return;
    }
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.defer = true;
    s.dataset.turnstile = "1";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Turnstile script blocked"));
    document.head.appendChild(s);
  });
  return turnstileLoader;
}

type TurnstileWindow = Window & {
  turnstile?: {
    render: (
      el: HTMLElement,
      opts: {
        sitekey: string;
        size: "invisible";
        callback: (token: string) => void;
        "error-callback"?: () => void;
      },
    ) => string;
    execute: (widgetId: string) => void;
    remove: (widgetId: string) => void;
  };
};

export async function runInvisibleTurnstile(siteKey: string): Promise<string> {
  await loadTurnstileScript();
  const tw = (window as TurnstileWindow).turnstile;
  if (!tw) throw new Error("Turnstile unavailable");
  const mount = document.createElement("div");
  mount.style.display = "none";
  document.body.appendChild(mount);
  return new Promise((resolve, reject) => {
    const widgetId = tw.render(mount, {
      sitekey: siteKey,
      size: "invisible",
      callback: (token) => {
        tw.remove(widgetId);
        mount.remove();
        resolve(token);
      },
      "error-callback": () => {
        tw.remove(widgetId);
        mount.remove();
        reject(new Error("Turnstile challenge failed"));
      },
    });
    tw.execute(widgetId);
  });
}

type GuestClaimResponse = {
  tenant_id?: number;
  company_code?: string;
  redirect?: string;
  pool_empty?: boolean;
  message?: string;
  fallback?: string;
  session?: {
    access_token: string;
    refresh_token: string;
    expires_in?: number;
  };
};

export async function claimGuestPracticeStore(turnstileToken: string): Promise<GuestClaimResponse> {
  const res = await apiFetch<GuestClaimResponse>(
    "/api/v1/demo/guest",
    {
      method: "POST",
      body: JSON.stringify({ turnstile_token: turnstileToken }),
    },
    { silent: true },
  );
  if (!res.success) {
    throw new Error(res.message ?? "Could not open practice store.");
  }
  return res.data ?? {};
}

export async function applyGuestSession(session: NonNullable<GuestClaimResponse["session"]>) {
  const { auth } = await getSupabase();
  const { error } = await auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
  if (error) throw error;
}