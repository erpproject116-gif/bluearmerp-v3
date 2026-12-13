import { splitProps, type JSX } from "solid-js";

export type SkeletonProps = JSX.HTMLAttributes<HTMLSpanElement> & {
  width?: string;
  height?: string;
};

export function Skeleton(props: SkeletonProps) {
  const [local, rest] = splitProps(props, ["class", "width", "height", "style"]);
  const style = () => {
    const base = typeof local.style === "string" ? local.style : "";
    const w = local.width ? `width:${local.width};` : "";
    const h = local.height ? `height:${local.height};` : "";
    return `${w}${h}${base}`;
  };
  return <span class={`sk${local.class ? ` ${local.class}` : ""}`} style={style() || undefined} {...rest} />;
}