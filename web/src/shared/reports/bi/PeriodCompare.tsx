import { For } from "solid-js";
import "../reports.css";

export const PERIOD_COMPARE_OPTIONS = [
  "Previous month",
  "Same month last year",
  "Previous quarter",
  "Same quarter last year",
  "Year to date vs prior year to date",
  "Previous equivalent period",
  "Custom",
] as const;

export function PeriodCompare(props: { value: string; onChange: (value: string) => void }) {
  return (
    <div class="rpt-bar" role="group" aria-label="Compare period">
      <For each={PERIOD_COMPARE_OPTIONS}>
        {(option) => (
          <button
            type="button"
            class="rpt-chip"
            aria-pressed={props.value === option}
            onClick={() => props.onChange(option)}
          >
            {option}
          </button>
        )}
      </For>
    </div>
  );
}
