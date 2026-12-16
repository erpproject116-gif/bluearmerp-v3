import { Show, createEffect, type JSX } from "solid-js";
import { useAuth } from "../../auth-context";
import { bindUiMode, simpleReportsEnabled } from "../../uiMode";

export type ReportPagesGateProps = {
  children: JSX.Element;
  /** Classic report markup when "Enable New Report Pages" is OFF. Default: nothing. */
  fallback?: JSX.Element;
};

/** Bind reports/simple-view prefs from auth (print routes and pages without ReportPageLayout). */
export function useBindReportPagesUi() {
  const auth = useAuth();
  createEffect(() => {
    const id = auth.me?.user.id;
    const tenantId = auth.me?.active_tenant_id ?? auth.me?.tenant.id;
    if (id && tenantId) bindUiMode(tenantId, id);
  });
}

/**
 * Shared switch for new report chrome (`.rpt-root` / v1.3).
 * Binds per-user UI prefs (needed on print routes outside AppLayout), then shows
 * children only when `simpleReportsEnabled()` is ON.
 */
export function ReportPagesGate(props: ReportPagesGateProps) {
  useBindReportPagesUi();

  return (
    <Show when={simpleReportsEnabled()} fallback={props.fallback ?? null}>
      {props.children}
    </Show>
  );
}
