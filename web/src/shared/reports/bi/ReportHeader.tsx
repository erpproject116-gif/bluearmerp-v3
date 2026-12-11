import { Show, type JSX } from "solid-js";
import "../reports.css";

export type ReportFreshness = "closed" | "updated" | "stale";

/** Title is an h2. The shell header already owns the page h1. No Simple/Full control. */
export function ReportHeader(props: {
  title: string;
  period: string;
  basis?: string;
  scope?: string;
  freshness?: ReportFreshness;
  freshnessLabel?: string;
  actions?: JSX.Element;
}) {
  return (
    <div class="rpt-h">
      <div>
        <h2 class="rpt-title">{props.title}</h2>
        <p class="rpt-meta">
          {props.period}
          <Show when={props.basis}> · {props.basis}</Show>
          <Show when={props.scope}> · {props.scope}</Show>
        </p>
        <Show when={props.freshnessLabel}>
          <p class="rpt-meta" data-freshness={props.freshness ?? "updated"}>
            {props.freshnessLabel}
          </p>
        </Show>
      </div>
      <div class="rpt-actions">{props.actions}</div>
    </div>
  );
}
