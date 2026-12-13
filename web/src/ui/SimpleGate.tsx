import { Show, createEffect, type JSX } from "solid-js";
import { useAuth } from "../shared/auth-context";
import { bindUiMode, simpleViewEnabled } from "../shared/uiMode";

export type SimpleGateProps = {
  children: JSX.Element;
  /** Full view when Simple mode is off */
  fallback: JSX.Element;
};

/** Renders children inside `.ba-simple` when the user has Simple view on; binds UI prefs from auth. */
export function SimpleGate(props: SimpleGateProps) {
  const auth = useAuth();

  createEffect(() => {
    const id = auth.me?.user.id;
    const tenantId = auth.me?.active_tenant_id ?? auth.me?.tenant.id;
    if (id && tenantId) bindUiMode(tenantId, id);
  });

  return (
    <Show when={simpleViewEnabled()} fallback={props.fallback}>
      <div class="ba-simple">{props.children}</div>
    </Show>
  );
}