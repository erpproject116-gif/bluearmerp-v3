import { Show, type JSX } from "solid-js";

export type EmptyStateProps = {
  artwork?: JSX.Element;
  title: JSX.Element;
  message?: JSX.Element;
  taglish?: JSX.Element;
  action?: JSX.Element;
  class?: string;
};

export function EmptyState(props: EmptyStateProps) {
  return (
    <div class={`empty${props.class ? ` ${props.class}` : ""}`}>
      <Show when={props.artwork}>
        <div class="art">{props.artwork}</div>
      </Show>
      <div class="et">{props.title}</div>
      <Show when={props.message}>
        <p>{props.message}</p>
      </Show>
      <Show when={props.taglish}>
        <div class="tl">{props.taglish}</div>
      </Show>
      <Show when={props.action}>
        <div class="acts">{props.action}</div>
      </Show>
    </div>
  );
}