import { A } from "@solidjs/router";
import { Show, createEffect, createSignal, For } from "solid-js";
import { apiFetch } from "../../shared/api";
import { hasPermission, useAuth } from "../../shared/auth-context";
import { SampleViewToggle } from "../../shared/SampleDataBanner";
import { setSampleViewMode } from "../../shared/sampleView";
import { sampleDataEngineEnabled } from "../../shared/trialSampleData";
import { useToast } from "../../shared/toast";
import { uiLabel } from "../../shared/branding/uiLabel";
import { BookCtaLink } from "../../shared/BookCtaLink";
import { SAMPLE_DATA_PAGE, SAMPLE_DATA_REMOVE_DIALOG } from "./sampleDataCopy";

type BatchStatus = {
  id?: number;
  status: string;
  tier?: string;
  anchor_date?: string;
  row_count?: number;
  progress?: Record<string, unknown>;
  error?: string;
  counts?: { rows?: number };
};

type RegistryLine = { label: string; count: number };

function progressPercent(st: BatchStatus | null): number | null {
  const p = st?.progress;
  if (!p || typeof p !== "object") return null;
  const raw = (p as { percent?: number }).percent ?? (p as { pct?: number }).pct;
  return typeof raw === "number" ? Math.min(100, Math.max(0, raw)) : null;
}

function registryLines(st: BatchStatus | null): RegistryLine[] {
  const rows = st?.row_count ?? st?.counts?.rows;
  if (rows != null && rows > 0) {
    return [{ label: "Tagged records in this batch", count: rows }];
  }
  return [];
}

export default function SampleDataSettingsPage() {
  const auth = useAuth();
  const toast = useToast();
  const [loading, setLoading] = createSignal(true);
  const [busy, setBusy] = createSignal<"load" | "remove" | null>(null);
  const [status, setStatus] = createSignal<BatchStatus | null>(null);
  const [confirmRemove, setConfirmRemove] = createSignal(false);
  const [pollTimer, setPollTimer] = createSignal<number | null>(null);

  const canManage = () =>
    hasPermission(auth.me, "settings.sample_data", "write") ||
    hasPermission(auth.me, "settings.sample_data", "read");
  const canWrite = () => hasPermission(auth.me, "settings.sample_data", "write");
  const engineOn = () => sampleDataEngineEnabled();
  const isDemo = () => Boolean(auth.me?.tenant?.is_demo);

  const loadStatus = async () => {
    if (!canManage() || !engineOn()) {
      setLoading(false);
      return;
    }
    const res = await apiFetch<BatchStatus>("/api/v1/settings/sample-data/status", {}, { silent: true });
    setLoading(false);
    if (res.success && res.data) {
      setStatus(res.data);
      const s = res.data.status;
      if (s === "loading" || s === "removing") {
        if (pollTimer() == null) {
          const id = window.setInterval(() => void loadStatus(), 2000);
          setPollTimer(id);
        }
      } else if (pollTimer() != null) {
        window.clearInterval(pollTimer()!);
        setPollTimer(null);
        await auth.refresh();
      }
    } else if (res.message && !res.success) {
      toast.error(res.message);
    }
  };

  createEffect(() => {
    void loadStatus();
    return () => {
      if (pollTimer() != null) window.clearInterval(pollTimer()!);
    };
  });

  const startLoad = async (tier: "lite" | "standard") => {
    if (!canWrite()) return;
    setBusy("load");
    const key = crypto.randomUUID();
    const res = await apiFetch("/api/v1/settings/sample-data/load", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({ tier: tier === "standard" ? "standard" : "lite" }),
    });
    setBusy(null);
    if (!res.success) {
      toast.error(res.message ?? "Could not start load.");
      return;
    }
    toast.success("Sample data load started.");
    await loadStatus();
  };

  const startRemove = async () => {
    if (!canWrite()) return;
    setConfirmRemove(false);
    setBusy("remove");
    const res = await apiFetch("/api/v1/settings/sample-data/remove", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    });
    setBusy(null);
    if (!res.success) {
      toast.error(res.message ?? "Could not start remove.");
      return;
    }
    toast.success("Sample data remove started.");
    setSampleViewMode("real");
    await loadStatus();
  };

  const st = () => status();
  const loaded = () => st()?.status === "loaded";
  const inFlight = () => st()?.status === "loading" || st()?.status === "removing";
  const pct = () => progressPercent(st());

  return (
    <div class="mx-auto max-w-3xl space-y-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 class="text-xl font-semibold text-slate-900">{SAMPLE_DATA_PAGE.title}</h1>
          <p class="mt-1 text-sm text-slate-600">{SAMPLE_DATA_PAGE.subtitle}</p>
          <Show when={!isDemo()}>
            <p class="mt-2 text-sm text-slate-600">{SAMPLE_DATA_PAGE.realDataNote}</p>
          </Show>
        </div>
        <SampleViewToggle />
      </div>

      <Show when={!engineOn()}>
        <p class="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          Sample data is not enabled in this environment.
        </p>
      </Show>

      <Show when={engineOn() && !canManage()}>
        <p class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          You need owner or admin access to manage sample data.
        </p>
      </Show>

      <Show when={engineOn() && canManage()}>
        <Show
          when={!loading()}
          fallback={<p class="text-sm text-slate-500">{uiLabel("common.loading")}</p>}
        >
          <div class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <Show when={st()?.status === "none" || !st()}>
              <p class="text-sm text-slate-600">{SAMPLE_DATA_PAGE.statusNone}</p>
            </Show>
            <Show when={st()?.status === "loading"}>
              <p class="text-sm font-medium text-slate-800">{SAMPLE_DATA_PAGE.statusLoading}</p>
              <Show when={pct() != null}>
                <div class="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div class="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct()}%` }} />
                </div>
                <p class="text-xs text-slate-500">{pct()}%</p>
              </Show>
            </Show>
            <Show when={st()?.status === "removing"}>
              <p class="text-sm font-medium text-slate-800">{SAMPLE_DATA_PAGE.statusRemoving}</p>
              <Show when={pct() != null}>
                <div class="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div class="h-full rounded-full bg-amber-600 transition-all" style={{ width: `${pct()}%` }} />
                </div>
              </Show>
            </Show>
            <Show when={st()?.status === "failed"}>
              <p class="text-sm text-red-700">{SAMPLE_DATA_PAGE.statusFailed}</p>
              <Show when={st()?.error}>
                <p class="text-xs text-red-600">{st()!.error}</p>
              </Show>
            </Show>
            <Show when={loaded()}>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p class="font-medium text-slate-900">
                    Loaded
                    <Show when={st()?.tier}>
                      <span class="text-slate-600"> · {st()!.tier}</span>
                    </Show>
                  </p>
                  <Show when={st()?.anchor_date}>
                    <p class="text-xs text-slate-500">Anchor date {st()!.anchor_date}</p>
                  </Show>
                </div>
                <span class="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  Loaded
                </span>
              </div>
              <table class="mt-3 w-full text-sm">
                <thead>
                  <tr class="border-b border-slate-200 text-left text-xs text-slate-500">
                    <th class="py-2">What was added</th>
                    <th class="py-2 text-right">How many</th>
                  </tr>
                </thead>
                <tbody>
                  <For each={registryLines(st())}>
                    {(line) => (
                      <tr class="border-b border-slate-100">
                        <td class="py-2">{line.label}</td>
                        <td class="py-2 text-right font-medium">{line.count}</td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </Show>

            <Show when={canWrite()}>
              <div class="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  class="rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                  disabled={busy() !== null || inFlight() || loaded()}
                  onClick={() => void startLoad("lite")}
                >
                  {busy() === "load" ? "Starting…" : SAMPLE_DATA_PAGE.loadLite}
                </button>
                <button
                  type="button"
                  class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                  disabled={busy() !== null || inFlight() || loaded()}
                  onClick={() => void startLoad("standard")}
                >
                  {SAMPLE_DATA_PAGE.loadFull}
                </button>
                <button
                  type="button"
                  class="rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                  disabled={busy() !== null || inFlight() || !loaded()}
                  onClick={() => setConfirmRemove(true)}
                >
                  {busy() === "remove" ? "Removing…" : SAMPLE_DATA_PAGE.remove}
                </button>
              </div>
              <p class="text-xs text-slate-500">{SAMPLE_DATA_PAGE.manageNote}</p>
            </Show>

            <div class="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              <p class="font-medium">Good to know</p>
              <ul class="mt-2 list-disc space-y-1 pl-5 text-xs">
                <li>Sample records use their own numbers (SMP-...). Your real numbers never skip.</li>
                <li>This is a sample record. You cannot use it in your real records.</li>
                <li>Anything you add while viewing sample data is removed with it.</li>
              </ul>
            </div>
          </div>
        </Show>
      </Show>

      <Show when={confirmRemove()}>
        <div class="fixed inset-0 z-50 flex items-end justify-center overflow-hidden bg-slate-900/30 p-0 sm:items-center sm:overflow-y-auto sm:p-4">
          <div
            class="flex h-[min(100dvh,100svh)] max-h-[min(100dvh,100svh)] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:my-4 sm:h-auto sm:max-h-[min(100dvh,100svh)] sm:rounded-2xl"
            role="dialog"
            aria-labelledby="remove-sample-title"
          >
            <div class="min-h-0 flex-1 overflow-y-auto p-6">
            <h2 id="remove-sample-title" class="text-lg font-semibold text-slate-900">
              {SAMPLE_DATA_REMOVE_DIALOG.title}
            </h2>
            <p class="mt-2 text-sm text-slate-600">{SAMPLE_DATA_REMOVE_DIALOG.intro}</p>
            <ul class="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
              <For each={registryLines(st())}>
                {(line) => (
                  <li>
                    {line.count} {line.label.toLowerCase()}
                  </li>
                )}
              </For>
              <Show when={registryLines(st()).length === 0}>
                <li>All tagged sample rows in this batch</li>
              </Show>
            </ul>
            <p class="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-950">
              <strong>{SAMPLE_DATA_REMOVE_DIALOG.ownRecords}</strong> {SAMPLE_DATA_REMOVE_DIALOG.ownRecordsDetail}
            </p>
            <p class="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              {SAMPLE_DATA_REMOVE_DIALOG.sampleViewAdded}
            </p>
            </div>
            <div class="flex shrink-0 justify-end gap-2 border-t border-stroke px-6 pt-4" style={{ "padding-bottom": "max(0.75rem, env(safe-area-inset-bottom))" }}>
              <button
                type="button"
                class="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium"
                onClick={() => setConfirmRemove(false)}
              >
                {SAMPLE_DATA_REMOVE_DIALOG.cancel}
              </button>
              <button
                type="button"
                class="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                onClick={() => void startRemove()}
              >
                {SAMPLE_DATA_REMOVE_DIALOG.confirm}
              </button>
            </div>
          </div>
        </div>
      </Show>

      <Show when={loaded()}>
        <div class="mt-6 flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <Show when={auth.me?.entitlement?.plan_kind === "trial_90d"}>
            <A href="/app/dashboard/onboarding" class="font-medium text-brand-600 hover:underline">
              {SAMPLE_DATA_PAGE.checklistTrial}
            </A>
          </Show>
          <BookCtaLink />
        </div>
      </Show>
    </div>
  );
}