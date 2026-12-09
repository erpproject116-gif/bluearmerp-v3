import { Show, createEffect, createSignal, onCleanup } from "solid-js";
import { useAuth } from "./auth-context";
import { apiFetch } from "./api";

type DemoSeedStatus = "running" | "done" | "failed";

function readSeedStatus(auth: ReturnType<typeof useAuth>): DemoSeedStatus | null {
  if (!auth.me?.tenant?.is_demo) return null;
  const raw = auth.me.tenant.demo_seed_status;
  if (raw === "running" || raw === "done" || raw === "failed") return raw;
  return null;
}

/** Dashboard card while demo sample data is seeding (polls /auth/me every 3s). */
export function DemoReadyCard() {
  const auth = useAuth();
  const [retrying, setRetrying] = createSignal(false);
  const [localError, setLocalError] = createSignal<string | null>(null);

  const status = () => readSeedStatus(auth);

  createEffect(() => {
    const st = status();
    if (st !== "running") return;
    const id = setInterval(() => {
      void auth.refresh();
    }, 3000);
    onCleanup(() => clearInterval(id));
  });

  const tryAgain = async () => {
    setLocalError(null);
    setRetrying(true);
    const res = await apiFetch("/api/v1/settings/demo-data/populate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purge_first: false, include_verify: true }),
    });
    setRetrying(false);
    if (!res.success) {
      setLocalError(res.message ?? "Could not reload sample data.");
      return;
    }
    await auth.refresh();
  };

  return (
    <Show when={status() != null}>
      <div class="rounded-lg border border-stroke bg-white px-4 py-3 text-sm shadow-sm">
        <Show when={status() === "running"}>
          <div class="flex items-start gap-3">
            <div class="mt-0.5 h-5 w-5 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
            <div>
              <p class="font-medium text-text-primary">Loading sample data</p>
              <p class="mt-1 text-text-secondary">
                Your demo workspace is ready to explore. Sample partners, items, and documents are still being added.
              </p>
            </div>
          </div>
        </Show>
        <Show when={status() === "done"}>
          <p class="font-medium text-emerald-800">Sample data is ready</p>
          <p class="mt-1 text-text-secondary">Click around the dashboard and modules — everything is practice data.</p>
        </Show>
        <Show when={status() === "failed"}>
          <p class="font-medium text-red-800">Sample data did not finish loading</p>
          <p class="mt-1 text-text-secondary">You can still explore the workspace. Try running the sample data load again.</p>
          <Show when={localError()}>
            <p class="mt-2 text-xs text-red-600">{localError()}</p>
          </Show>
          <button
            type="button"
            class="mt-3 rounded-lg border border-stroke bg-white px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-slate-50 disabled:opacity-60"
            disabled={retrying()}
            onClick={() => void tryAgain()}
          >
            {retrying() ? "Retrying…" : "Try again"}
          </button>
        </Show>
      </div>
    </Show>
  );
}