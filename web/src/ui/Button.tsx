import { Show, splitProps, type JSX } from "solid-js";
import { Icon, type IconName } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md";

export type ButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: IconName;
};

export function Button(props: ButtonProps) {
  const [local, rest] = splitProps(props, ["variant", "size", "loading", "icon", "class", "children", "disabled"]);
  const variant = () => local.variant ?? "secondary";
  const size = () => local.size ?? "md";

  const classes = () => {
    const parts = ["btn"];
    if (variant() === "primary") parts.push("primary");
    if (variant() === "ghost") parts.push("ghost");
    if (variant() === "danger") parts.push("danger");
    if (size() === "sm") parts.push("sm");
    if (local.class) parts.push(local.class);
    return parts.join(" ");
  };

  return (
    <button type="button" class={classes()} disabled={local.disabled || local.loading} {...rest}>
      <Show when={local.loading}>
        <Icon name="ui-loading" size={16} animate="spin" />
      </Show>
      <Show when={!local.loading && local.icon}>
        <Icon name={local.icon!} size={size() === "sm" ? 16 : 20} />
      </Show>
      <Show when={local.children}>
        <span>{local.children}</span>
      </Show>
    </button>
  );
}