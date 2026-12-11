import { createEffect, createSignal, Show } from "solid-js";
import { useAuth } from "../../shared/auth-context";
import { bindUiMode, setSimpleViewEnabled, simpleViewEnabled } from "../../shared/uiMode";

/** The one app-wide Simple view switch. Default OFF. Lives in Customize Home only. */
export function SimpleViewMasterSwitch() {
  const auth = useAuth();
  const [saveError, setSaveError] = createSignal("");

  createEffect(() => {
    const id = auth.me?.user.id;
    const tenantId = auth.me?.active_tenant_id ?? auth.me?.tenant.id;
    if (id && tenantId) bindUiMode(tenantId, id);
  });

  const toggle = async () => {
    setSaveError("");
    const next = !simpleViewEnabled();
    const saved = await setSimpleViewEnabled(next);
    if (!saved.ok) setSaveError("Couldn't save. Try again.");
  };

  return (
    <div class="mt-4 border-t border-stroke pt-4">
      <label class="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          role="switch"
          class="mt-1"
          aria-checked={simpleViewEnabled() ? "true" : "false"}
          checked={simpleViewEnabled()}
          onChange={() => void toggle()}
        />
        <span class="min-w-0">
          <span class="block text-sm font-medium text-text-primary">Enable Simple view</span>
          <span class="mt-0.5 block text-xs text-text-secondary">
            Off keeps today's screens. Reports keep their updated layout. On simplifies the other screens.
          </span>
        </span>
      </label>
      <Show when={saveError()}>
        <p class="mt-2 text-sm text-text-secondary" role="alert">
          {saveError()}
        </p>
      </Show>
    </div>
  );
}
