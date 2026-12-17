import { For, Show } from "solid-js";
import { Button } from "../../../ui/Button";

export type BaikoChoice = {
  token?: string;
  label: string;
  detail?: string;
};

export function ChoiceChips(props: {
  question: string;
  choices: BaikoChoice[];
  onPick: (label: string) => void;
  disabled?: boolean;
}) {
  return (
    <div class="space-y-2 rounded-xl border border-stroke bg-surface px-3 py-2.5">
      <p class="m-0 text-sm font-medium text-text-primary">{props.question}</p>
      <Show when={props.choices.length > 0}>
        <div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap" role="group" aria-label="Choices">
          <For each={props.choices}>
            {(choice) => (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                class="min-h-11 w-full justify-start text-left sm:w-auto"
                disabled={props.disabled}
                aria-label={choice.detail ? `${choice.label}. ${choice.detail}` : choice.label}
                onClick={() => props.onPick(choice.token || choice.label)}
              >
                <span class="font-medium">{choice.label}</span>
                <Show when={choice.detail}>
                  <span class="mt-0.5 block text-sm text-text-secondary">{choice.detail}</span>
                </Show>
              </Button>
            )}
          </For>
        </div>
      </Show>
      <p class="m-0 text-sm text-text-secondary">Or type your answer below.</p>
    </div>
  );
}
