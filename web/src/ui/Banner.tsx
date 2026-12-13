import { Show, splitProps, type JSX } from "solid-js";
import { Icon, type IconName } from "./Icon";

export type BannerTone = "info" | "warn" | "danger" | "ok";

const TONE_ICON: Record<BannerTone, IconName> = {
  info: "ui-info",
  warn: "ui-warning",
  danger: "ui-error",
  ok: "ui-success",
};

export type BannerProps = {
  tone: BannerTone;
  title?: JSX.Element;
  children?: JSX.Element;
  action?: JSX.Element;
  class?: string;
};

export function Banner(props: BannerProps) {
  const [local, rest] = splitProps(props, ["tone", "title", "children", "action", "class"]);
  return (
    <div class={`banner ${local.tone}${local.class ? ` ${local.class}` : ""}`} role="status" {...rest}>
      <Icon class="ic svg" name={TONE_ICON[local.tone]} size={20} />
      <div>
        <Show when={local.title}>
          <b>{local.title}</b>
        </Show>
        <Show when={local.children}>{local.children}</Show>
      </div>
      <Show when={local.action}>
        <div class="act">{local.action}</div>
      </Show>
    </div>
  );
}