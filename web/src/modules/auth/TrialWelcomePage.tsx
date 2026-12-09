import { createSignal, onMount, Show } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { apiFetch, getAccessToken } from "../../shared/api";
import { useAuth } from "../../shared/auth-context";
import { resolveAppEntryPath } from "../../shared/resolveAppEntryPath";
import { setSampleViewMode } from "../../shared/sampleView";
import { trialSampleDataEnabled } from "../../shared/trialSampleData";
import { AuthAlert, AuthShell } from "./AuthShell";

type StartChoice = "empty" | "sample";

const POLL_MS = 2000;

export default function TrialWelcomePage() {
  const navigate = useNavigate();
  const auth = useAuth();
  const [choice, setChoice] = createSignal<StartChoice>("empty");
  const [loading, setLoading] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  const [statusMsg, setStatusMsg] = createSignal<string | null>(null);

  onMount(() => {
    if (!trialSampleDataEnabled()) {
      void navigate("/welcome", { replace: true });
    }
  });

  const waitForLoaded = async (): Promise<boolean> => {
    for (let i = 0; i < 120; i++) {
      const res = await apiFetch<{ status: string }>("/api/v1/settings/sample-data/status", {}, { silent: true });
      if (res.data?.status === "loaded") return true;
      if (res.data?.status === "failed") return false;
      await new Promise((r) => setTimeout(r, POLL_MS));
    }
    return false;
  };

  const continueNext = async () => {
    setError(null);
    setLoading(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        navigate("/signin", { replace: true });
        return;
      }
      await auth.refresh();
      if (!auth.me) {
        setError("Workspace not ready yet. Try again in a moment.");
        return;
      }

      if (choice() === "sample") {
        setStatusMsg("Loading sample store…");
        const key = crypto.randomUUID();
        const res = await apiFetch("/api/v1/settings/sample-data/load", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": key,
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ tier: "lite" }),
        });
        if (!res.success) {
          setError(res.message ?? "Could not load sample data.");
          return;
        }
        const ok = await waitForLoaded();
        if (!ok) {
          setError("Sample data is still loading. Open Settings → Sample data to check progress.");
        }
        setSampleViewMode("sample");
        navigate("/app/dashboard", { replace: true });
        return;
      }

      const href = await resolveAppEntryPath(auth.me);
      navigate(href, { replace: true });
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
      setStatusMsg(null);
    }
  };

  const displayName = () => {
    const n = auth.me?.user?.full_name?.trim();
    if (n) return n.split(/\s+/)[0];
    return "there";
  };

  return (
    <AuthShell
      title={`Welcome, ${displayName()}. Your trial is ready.`}
      subtitle="How would you like to start?"
      heroTitle="Your own workspace is ready."
      heroBody="Start empty with your real business data, or explore a sample store in a separate view you can remove any time."
      trustPoints={[
        "14-day trial — no credit card",
        "Sample data never touches your real records",
        "Add or remove sample data later in Settings",
      ]}
      footer={
        <p class="mt-6 text-xs text-text-secondary">
          <button type="button" class="font-medium text-brand-600 hover:underline" onClick={() => navigate("/demo")}>
            Try the demo, no signup
          </button>
        </p>
      }
    >
      <div class="mt-8 space-y-5">
        <div class="grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            class={`rounded-xl border p-5 text-left transition ${
              choice() === "empty"
                ? "border-2 border-brand-600 bg-brand-50"
                : "border-stroke bg-white hover:border-brand-200"
            }`}
            onClick={() => setChoice("empty")}
          >
            <h2 class="text-base font-semibold text-text-primary">Start with an empty workspace</h2>
            <p class="mt-2 text-sm text-text-secondary">
              A clean workspace for your own business. Best when you are ready to add your real items and customers.
            </p>
            <span class="mt-3 inline-block rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-800">
              Suggested
            </span>
          </button>
          <button
            type="button"
            class={`rounded-xl border p-5 text-left transition ${
              choice() === "sample"
                ? "border-2 border-brand-600 bg-brand-50"
                : "border-stroke bg-white hover:border-brand-200"
            }`}
            onClick={() => setChoice("sample")}
          >
            <h2 class="text-base font-semibold text-text-primary">Start with a sample store</h2>
            <p class="mt-2 text-sm text-text-secondary">
              Duyan Home &amp; Grocery — a practice shop with branches and sample sales. Shown apart from your data.
            </p>
          </button>
        </div>

        <p class="rounded-lg border border-stroke bg-surface px-3 py-2 text-sm text-text-secondary">
          You can add or remove sample data anytime. Your own records are never touched.
        </p>

        <Show when={statusMsg()}>
          <p class="text-sm text-text-secondary">{statusMsg()}</p>
        </Show>

        <button
          type="button"
          disabled={loading()}
          class="w-full rounded-lg bg-brand-600 px-4 py-3 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60 sm:ml-auto sm:max-w-xs sm:w-full"
          onClick={() => void continueNext()}
        >
          {loading() ? "Please wait…" : "Continue"}
        </button>

        <AuthAlert error={error()} />
      </div>
    </AuthShell>
  );
}