import { For } from "solid-js";
import "../reports.css";

export type SavedView = { id: string; name: string };

/**
 * Lists this user's saved views. Share, pin-for-team and scheduled email are not available.
 */
export function SavedViewPicker(props: { views: SavedView[]; onPick: (id: string) => void }) {
  return (
    <label class="rpt-meta">
      Saved views
      <select class="rpt-search" aria-label="Saved views" onChange={(e) => props.onPick(e.currentTarget.value)}>
        <option value="">Choose a saved view</option>
        <For each={props.views}>{(view) => <option value={view.id}>{view.name}</option>}</For>
      </select>
    </label>
  );
}
