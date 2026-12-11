import { Show } from "solid-js";
import "../reports.css";

export type KpiTone = "good" | "bad" | "neutral";

/** Meaning line is one sentence. Tone is chosen by the caller (costs up = bad, cash up = good). */
export function KpiCard(props: {
  label: string;
  value: string;
  meaning: string;
  tone?: KpiTone;
  change?: string;
  onOpen?: () => void;
}) {
  const tone = () => props.tone ?? "neutral";
  return (
    <button type="button" class="rpt-kpi" onClick={() => props.onOpen?.()}>
      <span class="rpt-meta">{props.label}</span>
      <span class={`rpt-kpi-value rpt-${tone()}`}>{props.value}</span>
      <Show when={props.change}>
        <span class="rpt-meta">{props.change}</span>
      </Show>
      <span class="rpt-meaning">{props.meaning}</span>
    </button>
  );
}
