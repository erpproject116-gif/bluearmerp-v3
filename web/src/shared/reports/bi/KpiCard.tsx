import { Show } from "solid-js";
import { A } from "@solidjs/router";
import "../reports.css";

export type KpiTone = "good" | "bad" | "neutral";

/** Meaning line is one sentence. Tone is chosen by the caller (costs up = bad, cash up = good). */
export function KpiCard(props: {
  label: string;
  value: string;
  meaning: string;
  tone?: KpiTone;
  change?: string;
  changeTone?: KpiTone;
  href?: string;
  emphasis?: boolean;
  onOpen?: () => void;
}) {
  const tone = () => props.tone ?? "neutral";
  const changeTone = () => props.changeTone ?? "neutral";
  const body = () => (
    <>
      <span class="rpt-meta">{props.label}</span>
      <span class={`rpt-kpi-value rpt-${tone()}`}>{props.value}</span>
      <Show when={props.change}>
        <span class={`rpt-change rpt-${changeTone()}`}>{props.change}</span>
      </Show>
      <span class="rpt-meaning">{props.meaning}</span>
    </>
  );
  const className = () => `rpt-kpi${props.emphasis ? " rpt-emphasis" : ""}`;

  if (props.href) {
    return (
      <A href={props.href} class={className()}>
        {body()}
      </A>
    );
  }
  return (
    <button type="button" class={className()} onClick={() => props.onOpen?.()}>
      {body()}
    </button>
  );
}
