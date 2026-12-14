import { createSignal, onMount, Show } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { useAuth } from "../../shared/auth-context";
import { DEFAULT_BRAND_LOGO_URL } from "../../shared/branding/defaults";
import {
  applyGuestSession,
  claimGuestPracticeStore,
  fetchGuestDemoStatus,
  runInvisibleTurnstile,
} from "./guestDemo";

const turnstileSiteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() ?? "";

export default function GuestDemoPreparingPage() {
  const navigate = useNavigate();
  const auth = useAuth();
  const [error, setError] = createSignal<string | null>(null);
  const [detail, setDetail] = createSignal<string | null>(null);

  onMount(() => {
    void start();
  });

  const start = async () => {
    setError(null);
    setDetail("Checking availability…");
    const status = await fetchGuestDemoStatus();
    if (!status?.guest_demo_enabled) {
      navigate("/demo", { replace: true });
      return;
    }
    if (status.turnstile_required && !turnstileSiteKey) {
      setError("Practice signup is not fully configured. Use the email demo instead.");
      return;
    }
    try {
      setDetail("Preparing your sample store… This can take up to a minute the first time.");
      let token = "";
      if (status.turnstile_required) {
        token = await runInvisibleTurnstile(turnstileSiteKey);
      }
      const data = await claimGuestPracticeStore(token);
      if (data.pool_empty) {
        setError(data.message ?? "All practice stores are busy. Try again in a minute, or use your email.");
        setDetail(null);
        return;
      }
      if (data.session) {
        await applyGuestSession(data.session);
      }
      await auth.refresh();
      const dest = data.redirect?.trim() || "/app/dashboard";
      navigate(dest, { replace: true });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not open practice store.";
      if (/blocked|Turnstile/i.test(msg)) {
        setError("Captcha could not run in this browser. Use the email demo instead.");
        return;
      }
      setError(msg);
    }
  };

  return (
    <div class="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <img src={DEFAULT_BRAND_LOGO_URL} alt="" class="mb-6 h-12 w-auto opacity-90" />
      <h1 class="text-xl font-semibold text-slate-900">Preparing your sample store</h1>
      <p class="mt-2 max-w-md text-sm text-slate-600">
        {detail() ?? "This usually takes a moment. Nothing here is real — it is a practice workspace for 24 hours."}
      </p>
      <Show when={!error()}>
        <div class="mt-8 h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" aria-hidden="true" />
      </Show>
      <Show when={error()}>
        <p class="mt-6 max-w-md text-sm text-rose-800">{error()}</p>
        <div class="mt-4 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            onClick={() => void start()}
          >
            Try again
          </button>
          <button
            type="button"
            class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            onClick={() => navigate("/demo")}
          >
            Use email demo
          </button>
        </div>
      </Show>
    </div>
  );
}