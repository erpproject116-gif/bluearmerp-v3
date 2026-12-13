import { Show, type JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Icon, type IconName } from "./Icon";

export type StartTileProps = {
  href: string;
  icon: IconName;
  name: JSX.Element;
  why?: JSX.Element;
  count?: JSX.Element;
  class?: string;
};

export function StartTile(props: StartTileProps) {
  return (
    <A href={props.href} class={`tile${props.class ? ` ${props.class}` : ""}`}>
      <span class="kic">
        <Icon name={props.icon} size={20} />
      </span>
      <span>
        <b>{props.name}</b>
        <Show when={props.why}>
          <span>{props.why}</span>
        </Show>
      </span>
      <Show when={props.count}>
        <em>{props.count}</em>
      </Show>
    </A>
  );
}