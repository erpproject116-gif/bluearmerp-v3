import { For, Show } from "solid-js";
import "../reports.css";
import { SavedViewPicker, type SavedView } from "./SavedViewPicker";

export type ReportFilterChip = { id: string; label: string };

/** Chips for the filters already on the report. Extra filters stay behind the existing Run panel until a page opts in. */
export function ReportFilterBar(props: {
  chips: ReportFilterChip[];
  views?: SavedView[];
  onPickView?: (id: string) => void;
}) {
  return (
    <div class="rpt-bar">
      <For each={props.chips}>{(chip) => <span class="rpt-chip">{chip.label}</span>}</For>
      <Show when={props.views && props.onPickView}>
        <SavedViewPicker views={props.views ?? []} onPick={props.onPickView!} />
      </Show>
    </div>
  );
}
