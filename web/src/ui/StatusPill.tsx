import { splitProps, type JSX } from "solid-js";
import { Icon, type IconName } from "./Icon";

export type StatusTone = "draft" | "open" | "partial" | "done" | "late" | "void";

const TONE_ICON: Record<StatusTone, IconName> = {
  draft: "st-draft",
  open: "st-pending",
  partial: "st-partial",
  done: "st-approved",
  late: "st-overdue",
  void: "st-void",
};

export type StatusPillProps = {
  tone: StatusTone;
  children: JSX.Element;
  class?: string;
};

export function StatusPill(props: StatusPillProps) {
  const [local, rest] = splitProps(props, ["tone", "children", "class"]);
  return (
    <span class={`pill ${local.tone}${local.class ? ` ${local.class}` : ""}`} {...rest}>
      <Icon name={TONE_ICON[local.tone]} size={16} />
      {local.children}
    </span>
  );
}