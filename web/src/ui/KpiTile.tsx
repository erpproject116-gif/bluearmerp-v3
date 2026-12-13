import { Show, type JSX } from "solid-js";
import { Icon, type IconName } from "./Icon";

export type KpiTileProps = {
  label: JSX.Element;
  value: JSX.Element;
  hint?: JSX.Element;
  icon?: IconName;
  iconTone?: "default" | "warn";
  class?: string;
};

export function KpiTile(props: KpiTileProps) {
  return (
    <div class={`card kpi${props.class ? ` ${props.class}` : ""}`}>
      <Show when={props.icon}>
        <div class="kpi-head" style={{ display: "flex", "justify-content": "space-between", "align-items": "flex-start" }}>
          <span class="l">{props.label}</span>
          <span class={`kic${props.iconTone === "warn" ? " warn" : ""}`} style={{ display: "grid", "place-items": "center" }}>
            <Icon name={props.icon!} size={20} />
          </span>
        </div>
      </Show>
      <Show when={!props.icon}>
        <span class="l">{props.label}</span>
      </Show>
      <span class="v">{props.value}</span>
      <Show when={props.hint}>
        <span class="t" style={{ "font-size": "12px", color: "var(--color-text-muted)" }}>
          {props.hint}
        </span>
      </Show>
    </div>
  );
}