import { For, Show } from "solid-js";
import { Button } from "../../../ui/Button";

export type BaikoClarify = {
  question: string;
  choices: string[];
};

export function ClarifyChips(props: {
  clarify: BaikoClarify;
  onPick: (choice: string) => void;
  disabled?: boolean;
}) {
  return (
    <div class="space-y-2 rounded-xl border border-stroke bg-surface px-3 py-2.5">
      <p class="m-0 text-sm font-medium text-text-primary">{props.clarify.question}</p>
      <Show when={props.clarify.choices.length > 0}>
        <div class="flex flex-wrap gap-2">
          <For each={props.clarify.choices}>
            {(choice) => (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                class="min-h-11"
                disabled={props.disabled}
                onClick={() => props.onPick(choice)}
              >
                {choice}
              </Button>
            )}
          </For>
        </div>
      </Show>
      <p class="m-0 text-sm text-text-secondary">Or type your answer below.</p>
    </div>
  );
}
