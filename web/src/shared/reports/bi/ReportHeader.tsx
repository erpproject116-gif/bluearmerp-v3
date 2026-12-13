import { Show, type JSX } from "solid-js";
import "../reports.css";

export type ReportFreshness = "closed" | "updated" | "stale";

/** Title is an h2. The shell header already owns the page h1. No Simple/Full control. */
export function ReportHeader(props: {
  title: string;
  period: string;
  why?: string;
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
        <Show when={props.why}>
          <p class="rpt-why">{props.why}</p>
        </Show>
        <div class="rpt-rh">
          <b>{props.period}</b>
          <Show when={props.basis}>
            <span class="rpt-dot" aria-hidden="true" />
            <span>{props.basis}</span>
          </Show>
          <Show when={props.scope}>
            <span class="rpt-dot" aria-hidden="true" />
            <span>{props.scope}</span>
          </Show>
          <Show when={props.freshnessLabel}>
            <span class="rpt-dot" aria-hidden="true" />
            <span class="rpt-fresh" data-freshness={props.freshness ?? "updated"}>
              {props.freshnessLabel}
            </span>
          </Show>
        </div>
      </div>
      <div class="rpt-actions">{props.actions}</div>
    </div>
  );
}
