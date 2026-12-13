import { splitProps, type JSX } from "solid-js";

export type BadgeProps = {
  count?: boolean;
  children: JSX.Element;
  class?: string;
};

export function Badge(props: BadgeProps) {
  const [local, rest] = splitProps(props, ["count", "children", "class"]);
  const classes = () => `badge${local.count ? " count" : ""}${local.class ? ` ${local.class}` : ""}`;
  return (
    <span class={classes()} {...rest}>
      {local.children}
    </span>
  );
}