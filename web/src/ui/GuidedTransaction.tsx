import { Show, type JSX } from "solid-js";

export type GuidedTransactionProps = {
  /** Lifecycle, chain, next action, main column */
  main: JSX.Element;
  /** Summary, posting, related, history */
  rail?: JSX.Element;
  class?: string;
};

export function GuidedTransaction(props: GuidedTransactionProps) {
  return (
    <div class={`gt${props.class ? ` ${props.class}` : ""}`}>
      <div class="stack">{props.main}</div>
      <Show when={props.rail}>
        <aside class="rail">{props.rail}</aside>
      </Show>
    </div>
  );
}