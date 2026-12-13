import { For, Show, type JSX } from "solid-js";

export type LifecycleStep = {
  id: string;
  label: JSX.Element;
  state: "done" | "now" | "todo";
  step?: number;
};

export type LifecycleStatusProps = {
  label?: JSX.Element;
  steps: LifecycleStep[];
  class?: string;
};

export function LifecycleStatus(props: LifecycleStatusProps) {
  return (
    <div class={`card pad life${props.class ? ` ${props.class}` : ""}`}>
      <Show when={props.label}>
        <span class="lh">{props.label}</span>
      </Show>
      <For each={props.steps}>
        {(step, i) => (
          <>
            <Show when={i() > 0}>
              <span
                class={`bar${props.steps[i() - 1]?.state === "done" ? " done" : ""}`}
              />
            </Show>
            <span class={`ls ${step.state}`}>
              <i>{step.state === "done" ? "✓" : (step.step ?? i() + 1)}</i>
              {step.label}
            </span>
          </>
        )}
      </For>
    </div>
  );
}