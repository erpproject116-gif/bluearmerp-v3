import { For, Show, createMemo } from "solid-js";

export type BaikoStep = {
  seq?: number;
  kind: string;
  label: string;
  detail?: string;
  tool?: string;
  running?: boolean;
  /** elapsed for this step, e.g. "0.4s" */
  elapsed?: string;
};

function stepClass(step: BaikoStep): string {
  const kind = (step.kind || "").toLowerCase();
  if (step.running || kind === "running" || kind === "run") return "baiko-run";
  if (kind === "denied" || kind === "deny" || kind === "permission" || kind === "error") return "baiko-deny";
  if (kind === "waiting" || kind === "wait" || kind === "clarify") return "baiko-wait";
  return "";
}

export function StepList(props: { steps: BaikoStep[]; elapsedLabel?: string; title?: string }) {
  const done = createMemo(() => props.steps.filter((s) => !s.running && stepClass(s) !== "baiko-wait").length);
  const total = createMemo(() => props.steps.length);
  const header = createMemo(() => {
    const base = props.title || "Working on it";
    const n = total();
    if (n <= 0) return base;
    const parts = [`${base} · ${done()} of ${n} steps`];
    if (props.elapsedLabel) parts.push(props.elapsedLabel);
    return parts.join(" · ");
  });

  return (
    <Show when={props.steps.length > 0}>
      <div aria-live="polite">
        <div class="mb-1.5 flex items-center gap-2 text-sm text-text-secondary">
          <span class="font-medium text-text-primary">{header()}</span>
        </div>
        <ol class="baiko-steps">
          <For each={props.steps}>
            {(step) => (
              <li class={stepClass(step)}>
                <span class="baiko-lbl">
                  <span class={step.running ? "font-medium" : ""}>{step.label}</span>
                  <Show when={step.detail}>
                    <span class="baiko-res mt-0.5 block">{step.detail}</span>
                  </Show>
                </span>
                <Show when={step.elapsed}>
                  <span class="baiko-t">{step.elapsed}</span>
                </Show>
              </li>
            )}
          </For>
        </ol>
      </div>
    </Show>
  );
}
