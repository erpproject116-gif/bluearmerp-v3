import { For, type JSX } from "solid-js";

export type KeyValueItem = {
  label: JSX.Element;
  value: JSX.Element;
};

export type KeyValueProps = {
  items: KeyValueItem[];
  class?: string;
};

export function KeyValue(props: KeyValueProps) {
  return (
    <dl class={`kv${props.class ? ` ${props.class}` : ""}`}>
      <For each={props.items}>
        {(row) => (
          <>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </>
        )}
      </For>
    </dl>
  );
}