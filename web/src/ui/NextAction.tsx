import { Show, type JSX } from "solid-js";

export type NextActionProps = {
  title: JSX.Element;
  why?: JSX.Element;
  primary?: JSX.Element;
  secondary?: JSX.Element;
  class?: string;
};

export function NextAction(props: NextActionProps) {
  return (
    <div class={`next${props.class ? ` ${props.class}` : ""}`}>
      <div class="nt">
        <b>{props.title}</b>
        <Show when={props.why}>
          <span>{props.why}</span>
        </Show>
      </div>
      <Show when={props.primary || props.secondary}>
        <div class="acts">
          <Show when={props.secondary}>{props.secondary}</Show>
          <Show when={props.primary}>{props.primary}</Show>
        </div>
      </Show>
    </div>
  );
}