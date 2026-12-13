import { Show, type JSX } from "solid-js";

export type ModuleHubProps = {
  kpis?: JSX.Element;
  primary?: JSX.Element;
  secondary?: JSX.Element;
  tiles?: JSX.Element;
  class?: string;
};

export function ModuleHub(props: ModuleHubProps) {
  return (
    <div class={`hub${props.class ? ` ${props.class}` : ""}`}>
      <Show when={props.kpis}>{props.kpis}</Show>
      <Show when={props.primary || props.secondary}>
        <div class="hubgrid">
          <Show when={props.primary}>{props.primary}</Show>
          <Show when={props.secondary}>{props.secondary}</Show>
        </div>
      </Show>
      <Show when={props.tiles}>
        <div class="tiles">{props.tiles}</div>
      </Show>
    </div>
  );
}