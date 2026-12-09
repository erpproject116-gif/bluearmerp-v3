import { Show, createMemo } from "solid-js";
import { useNavigate, useLocation } from "@solidjs/router";
import { useAuth } from "./auth-context";
import { demoCopy, t } from "./demoCopy";
import { getSampleViewMode, setSampleViewMode } from "./sampleView";
import { queryClient } from "./queryClient";

export function SampleViewToggle() {
  const auth = useAuth();
  const loaded = () => Boolean(auth.me?.sample?.loaded);
  const mode = () => getSampleViewMode();
  const navigate = useNavigate();
  const loc = useLocation();

  const switchMode = (next: "real" | "sample") => {
    if (mode() === next) return;
    setSampleViewMode(next);
    queryClient.clear();
    navigate(loc.pathname + loc.search, { replace: true });
    window.location.reload();
  };

  return (
    <Show when={loaded() && !auth.me?.tenant?.is_demo}>
      <div class="flex items-center gap-2 text-xs text-neutral-700">
        <span class="hidden sm:inline text-neutral-500">{t(demoCopy.sample.toggleLabel)}:</span>
        <div class="inline-flex rounded-md border border-neutral-300 bg-white p-0.5">
          <button
            type="button"
            class={`rounded px-2 py-1 font-medium ${mode() === "real" ? "bg-neutral-900 text-white" : "text-neutral-700 hover:bg-neutral-100"}`}
            onClick={() => switchMode("real")}
          >
            My data
          </button>
          <button
            type="button"
            class={`rounded px-2 py-1 font-medium ${mode() === "sample" ? "bg-amber-600 text-white" : "text-neutral-700 hover:bg-neutral-100"}`}
            onClick={() => switchMode("sample")}
          >
            Sample data
          </button>
        </div>
      </div>
    </Show>
  );
}

export function SampleDataBanner() {
  const auth = useAuth();
  const loaded = () => Boolean(auth.me?.sample?.loaded);
  const inSample = createMemo(() => getSampleViewMode() === "sample");
  const isDemo = () => Boolean(auth.me?.tenant?.is_demo);

  const backToReal = () => {
    setSampleViewMode("real");
    queryClient.clear();
    window.location.reload();
  };

  const showSample = () => {
    setSampleViewMode("sample");
    queryClient.clear();
    window.location.reload();
  };

  return (
    <>
      <Show when={inSample() && !isDemo()}>
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p class="font-medium">{t(demoCopy.sample.viewing)}</p>
          <button
            type="button"
            class="shrink-0 rounded-md border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
            onClick={backToReal}
          >
            {t(demoCopy.sample.backToMyData)}
          </button>
        </div>
      </Show>
      <Show when={loaded() && !inSample() && !isDemo()}>
        <div class="mb-3 flex flex-wrap items-center gap-2 text-xs text-neutral-600">
          <span class="rounded-full border border-neutral-300 bg-neutral-50 px-2 py-0.5 font-medium text-neutral-800">
            Sample data is loaded and hidden
          </span>
          <button type="button" class="font-semibold text-amber-800 hover:underline" onClick={showSample}>
            Show sample data
          </button>
        </div>
      </Show>
    </>
  );
}