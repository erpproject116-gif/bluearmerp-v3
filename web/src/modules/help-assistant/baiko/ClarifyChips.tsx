import { ChoiceChips, type BaikoChoice } from "./ChoiceChips";

export type BaikoClarify = {
  question: string;
  choices: string[];
  /** Optional rich choices (label + detail). When set, preferred over string choices. */
  richChoices?: BaikoChoice[];
};

export function ClarifyChips(props: {
  clarify: BaikoClarify;
  onPick: (choice: string) => void;
  disabled?: boolean;
}) {
  const choices = (): BaikoChoice[] => {
    if (props.clarify.richChoices?.length) return props.clarify.richChoices;
    return (props.clarify.choices ?? []).map((label) => ({ label }));
  };
  return (
    <ChoiceChips
      question={props.clarify.question}
      choices={choices()}
      onPick={props.onPick}
      disabled={props.disabled}
    />
  );
}
