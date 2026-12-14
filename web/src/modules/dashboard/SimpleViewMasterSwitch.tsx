import { createEffect, createSignal, Show } from "solid-js";
import { useAuth } from "../../shared/auth-context";
import {
  bindUiMode,
  setSimpleReportsEnabled,
  setSimpleViewEnabled,
  simpleReportsEnabled,
  simpleViewEnabled,
} from "../../shared/uiMode";

/** Two independent per-user switches. Customize Home (and demo Home). */
export function SimpleViewMasterSwitch(props: { bare?: boolean }) {
  const auth = useAuth();
  const [viewSaveError, setViewSaveError] = createSignal("");
  const [reportsSaveError, setReportsSaveError] = createSignal("");

  createEffect(() => {
    const id = auth.me?.user.id;
    const tenantId = auth.me?.active_tenant_id ?? auth.me?.tenant.id;
    if (id && tenantId) bindUiMode(tenantId, id);
  });

  const toggleView = async () => {
    setViewSaveError("");
    const next = !simpleViewEnabled();
    const saved = await setSimpleViewEnabled(next);
    if (!saved.ok) setViewSaveError("Couldn't save. Try again.");
  };

  const toggleReports = async () => {
    setReportsSaveError("");
    const next = !simpleReportsEnabled();
    const saved = await setSimpleReportsEnabled(next);
    if (!saved.ok) setReportsSaveError("Couldn't save. Try again.");
  };

  return (
    <div
      class={
        props.bare ? "space-y-4" : "mt-4 space-y-4 border-t border-stroke pt-4"
      }
    >
      <label class="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          role="switch"
          class="mt-1"
          aria-checked={simpleViewEnabled() ? "true" : "false"}
          checked={simpleViewEnabled()}
          onChange={() => void toggleView()}
        />
        <span class="min-w-0">
          <span class="block text-sm font-medium text-text-primary">Enable Simple view</span>
          <span class="mt-0.5 block text-xs text-text-secondary">
            Off = today's screens. On = simpler screens with plain words.
          </span>
        </span>
      </label>
      <Show when={viewSaveError()}>
        <p class="text-sm text-text-secondary" role="alert">
          {viewSaveError()}
        </p>
      </Show>

      <label class="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          role="switch"
          class="mt-1"
          aria-checked={simpleReportsEnabled() ? "true" : "false"}
          checked={simpleReportsEnabled()}
          onChange={() => void toggleReports()}
        />
        <span class="min-w-0">
          <span class="block text-sm font-medium text-text-primary">Enable New Report Pages</span>
          <span class="mt-0.5 block text-xs text-text-secondary">
            On keeps the updated report layout. Off restores the classic report layout.
          </span>
        </span>
      </label>
      <Show when={reportsSaveError()}>
        <p class="text-sm text-text-secondary" role="alert">
          {reportsSaveError()}
        </p>
      </Show>
    </div>
  );
}
