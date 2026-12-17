import { For, Show } from "solid-js";
import { Button } from "../../../ui/Button";
import { ChoiceChips, type BaikoChoice } from "./ChoiceChips";

export type BaikoClarify = {
  question: string;
  choices: string[];
  /** Optional rich choices (label + detail). When set, preferred over string choices. */
  richChoices?: BaikoChoice[];
  branch_note?: string;
};

/** Parse "CODE · label · ₱1,234" style choice strings for mockup option layout. */
function splitChoice(raw: string): { title: string; sub?: string } {
  const parts = raw.split(/\s*[·|—-]\s+/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { title: parts[0]!, sub: parts.slice(1).join(" · ") };
  }
  return { title: raw };
}

export function ClarifyChips(props: {
  clarify: BaikoClarify;
  onPick: (choice: string) => void;
  disabled?: boolean;
}) {
  const rich = () => props.clarify.richChoices ?? [];
  const choices = () => (props.clarify.choices ?? []).slice(0, 5);

  return (
    <Show
      when={rich().length === 0}
      fallback={
        <ChoiceChips
          question={props.clarify.question}
          choices={rich()}
          onPick={props.onPick}
          disabled={props.disabled}
        />
      }
    >
      <div class="space-y-2">
        <p class="m-0 text-sm font-medium text-text-primary">{props.clarify.question}</p>
        <Show when={props.clarify.branch_note}>
          <p class="m-0 text-sm text-text-secondary">{props.clarify.branch_note}</p>
        </Show>
        <div class="baiko-clar">
          <For each={choices()}>
            {(c) => {
              const parts = splitChoice(c);
              return (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  class="baiko-opt !h-auto !min-h-11 !whitespace-normal !px-3 !py-2"
                  disabled={props.disabled}
                  onClick={() => props.onPick(c)}
                >
                  <span class="block font-medium">{parts.title}</span>
                  <Show when={parts.sub}>
                    <small>{parts.sub}</small>
                  </Show>
                </Button>
              );
            }}
          </For>
        </div>
        <p class="m-0 text-sm text-text-secondary">Or type your answer below.</p>
      </div>
    </Show>
  );
}
