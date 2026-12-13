import { Show, type JSX } from "solid-js";
import { Button } from "./Button";
import { Icon } from "./Icon";

export type FilterChipProps = {
  label: JSX.Element;
  active?: boolean;
  onClick?: () => void;
  onClear?: () => void;
  class?: string;
};

export function FilterChip(props: FilterChipProps) {
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      class={`chipf${props.active ? " on" : ""}${props.class ? ` ${props.class}` : ""}`}
      onClick={() => props.onClick?.()}
    >
      {props.label}
      <Show when={props.active && props.onClear}>
        <span
          class="x"
          role="button"
          tabIndex={0}
          aria-label="Remove filter"
          onClick={(e) => {
            e.stopPropagation();
            props.onClear?.();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              props.onClear?.();
            }
          }}
        >
          <Icon name="act-close" size={16} />
        </span>
      </Show>
    </Button>
  );
}