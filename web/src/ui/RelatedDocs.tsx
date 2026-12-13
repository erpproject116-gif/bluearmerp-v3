import { For, Show, type JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Icon } from "./Icon";

export type RelatedDocItem = {
  id: string;
  href: string;
  label: JSX.Element;
  meta?: JSX.Element;
  status?: JSX.Element;
};

export type RelatedDocsProps = {
  title?: JSX.Element;
  items: RelatedDocItem[];
  class?: string;
};

export function RelatedDocs(props: RelatedDocsProps) {
  return (
    <section class={`card pad${props.class ? ` ${props.class}` : ""}`}>
      <Show when={props.title}>
        <h3 class="sm">{props.title}</h3>
      </Show>
      <div class="rel">
        <For each={props.items}>
          {(item) => (
            <A href={item.href}>
              <Icon name="ui-document" size={20} />
              <span>
                {item.label}
                <Show when={item.meta}>
                  <small>{item.meta}</small>
                </Show>
              </span>
              <Show when={item.status}>{item.status}</Show>
            </A>
          )}
        </For>
      </div>
    </section>
  );
}