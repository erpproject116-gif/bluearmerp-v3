/**
 * <Icon> — BluearmERP Simple-mode icon (SolidJS).
 * Icons: Lucide subset (ISC) in icons.generated.ts.
 */
import { For, createEffect, on, splitProps, type JSX } from "solid-js";
import { Dynamic } from "solid-js/web";
import { ICON_NODES, type IconName } from "./icons.generated";

export type { IconName } from "./icons.generated";

export type IconSize = 16 | 20 | 24;
export type IconAnimate = "draw" | "spin" | "pulse" | "nudge" | "shake" | "float";

const STROKE: Record<IconSize, number> = { 16: 2, 20: 1.75, 24: 1.5 };

export type IconProps = {
  name: IconName;
  size?: IconSize;
  label?: string;
  animate?: IconAnimate;
  play?: unknown;
  class?: string;
};

export function Icon(props: IconProps): JSX.Element {
  const [p, rest] = splitProps(props, ["name", "size", "label", "animate", "play", "class"]);
  let el: SVGSVGElement | undefined;
  const size = (): IconSize => p.size ?? 20;

  createEffect(
    on(
      () => p.play,
      () => {
        if (!el || !p.animate || p.animate === "spin") return;
        el.removeAttribute("data-animate");
        void el.getBoundingClientRect();
        el.setAttribute("data-animate", p.animate);
      },
      { defer: true },
    ),
  );
  const onEnd = () => {
    if (el && p.animate !== "spin") el.removeAttribute("data-animate");
  };

  return (
    <svg
      ref={el}
      {...rest}
      class={`ui-icon i${size()}${p.class ? ` ${p.class}` : ""}`}
      width={size()}
      height={size()}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={STROKE[size()]}
      stroke-linecap="round"
      stroke-linejoin="round"
      data-animate={p.animate === "spin" ? "spin" : undefined}
      onAnimationEnd={onEnd}
      role={p.label ? "img" : undefined}
      aria-label={p.label}
      aria-hidden={p.label ? undefined : "true"}
      {...{ focusable: "false" }}
    >
      <For each={ICON_NODES[p.name]}>{([tag, attrs]) => <Dynamic component={tag} {...attrs} />}</For>
    </svg>
  );
}

export function IconLabel(props: {
  icon: IconName;
  children: JSX.Element;
  size?: IconSize;
  animate?: IconAnimate;
  play?: unknown;
}): JSX.Element {
  return (
    <span class="ui-icon-label">
      <Icon name={props.icon} size={props.size ?? 20} animate={props.animate} play={props.play} />
      <span>{props.children}</span>
    </span>
  );
}