import { Show, type JSX } from "solid-js";

export type KpiCardProps = {
  label: JSX.Element;
  value: JSX.Element;
  hint?: JSX.Element;
  class?: string;
};

export function KpiCard(props: KpiCardProps) {
  return (
    <div class={`card kpi${props.class ? ` ${props.class}` : ""}`}>
      <span class="l">{props.label}</span>
      <span class="v">{props.value}</span>
      <Show when={props.hint}>
        <span class="t">{props.hint}</span>
      </Show>
    </div>
  );
}