import { For, Show } from "solid-js";

export type BaikoStep = {
  seq?: number;
  kind: string;
  label: string;
  detail?: string;
  tool?: string;
  running?: boolean;
};

export function StepList(props: { steps: BaikoStep[]; elapsedLabel?: string }) {
  return (
    <Show when={props.steps.length > 0}>
      <div class="rounded-xl border border-stroke bg-surface px-3 py-2.5" aria-live="polite">
        <div class="mb-1.5 flex items-center gap-2 text-sm text-text-secondary">
          <span class="font-medium text-text-primary">Working on it</span>
          <Show when={props.elapsedLabel}>
            <span class="ml-auto tabular-nums">{props.elapsedLabel}</span>
          </Show>
        </div>
        <ol class="m-0 list-none space-y-1.5 p-0">
          <For each={props.steps}>
            {(step, i) => (
              <li
                class={`flex items-start gap-2 text-sm ${step.running ? "text-text-primary" : "text-text-secondary"}`}
              >
                <span class="mt-0.5 tabular-nums text-text-secondary">{(step.seq ?? i() + 1)}.</span>
                <span class="min-w-0 flex-1">
                  <span class={step.running ? "font-medium" : ""}>{step.label}</span>
                  <Show when={step.detail}>
                    <span class="mt-0.5 block text-text-secondary">{step.detail}</span>
                  </Show>
                </span>
              </li>
            )}
          </For>
        </ol>
      </div>
    </Show>
  );
}
