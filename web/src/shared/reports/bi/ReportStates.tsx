import { Show } from "solid-js";
import "../reports.css";

export function ReportSkeleton() {
  return (
    <div class="rpt-state" role="status" aria-busy="true" aria-label="Loading report">
      <div class="rpt-sk-row">
        <span class="rpt-sk" />
        <span class="rpt-sk" />
        <span class="rpt-sk" />
      </div>
      <div class="rpt-kpi-row">
        <span class="rpt-sk rpt-sk-kpi" />
        <span class="rpt-sk rpt-sk-kpi" />
        <span class="rpt-sk rpt-sk-kpi" />
        <span class="rpt-sk rpt-sk-kpi" />
      </div>
    </div>
  );
}

export function ReportEmpty(props: { reason: string; action?: string; onAction?: () => void }) {
  return (
    <div class="rpt-state">
      <p>{props.reason}</p>
      <Show when={props.action && props.onAction}>
        <button type="button" class="rpt-btn" onClick={() => props.onAction?.()}>
          {props.action}
        </button>
      </Show>
    </div>
  );
}

export function ReportError(props: { message: string; onRetry?: () => void }) {
  return (
    <div class="rpt-state" role="alert">
      <p>{props.message}</p>
      <Show when={props.onRetry}>
        <button type="button" class="rpt-btn" onClick={() => props.onRetry?.()}>
          Try again
        </button>
      </Show>
    </div>
  );
}

export function NoPermission(props: { permission: string; who?: string }) {
  return (
    <div class="rpt-state">
      <p>
        You need {props.permission}. {props.who ? `Ask ${props.who} to turn it on.` : "Ask an owner to turn it on."}
      </p>
    </div>
  );
}

export function NotYetAvailable(props: { what: string; meanwhile: string }) {
  return (
    <div class="rpt-state">
      <p>Not yet available</p>
      <p class="rpt-note">
        {props.what} {props.meanwhile}
      </p>
    </div>
  );
}

export function StaleBanner(props: { message: string; onRefresh?: () => void }) {
  return (
    <div class="rpt-state" data-freshness="stale">
      <p>{props.message}</p>
      <Show when={props.onRefresh}>
        <button type="button" class="rpt-btn" onClick={() => props.onRefresh?.()}>
          Refresh
        </button>
      </Show>
    </div>
  );
}
