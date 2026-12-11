import { For, Show, createSignal } from "solid-js";
import "../reports.css";
import { DrillNumber } from "./DrillNumber";
import type { MeData } from "../../auth-context";

export type DrillLevel = { label: string; href?: string; amount?: string };

/** Grouping, then documents. Stops at three levels. Phone uses the same list inside the report root. */
export function DrillPopover(props: {
  me: MeData | null | undefined;
  label: string;
  levels: DrillLevel[];
}) {
  const [open, setOpen] = createSignal(false);
  const shown = () => props.levels.slice(0, 3);
  return (
    <span class="rpt-menu">
      <button type="button" class="rpt-btn" onClick={() => setOpen((v) => !v)}>
        {props.label}
      </button>
      <Show when={open()}>
        <ul class="rpt-menu-list">
          <For each={shown()}>
            {(level) => (
              <li>
                <Show when={level.href} fallback={<span class="rpt-num">{level.label}</span>}>
                  <DrillNumber me={props.me} href={level.href!}>
                    {level.label}
                    <Show when={level.amount}> {level.amount}</Show>
                  </DrillNumber>
                </Show>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </span>
  );
}
