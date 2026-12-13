import { For, Show, type JSX } from "solid-js";

export type ActivityItem = {
  id: string;
  when: JSX.Element;
  who: JSX.Element;
  what: JSX.Element;
  detail?: JSX.Element;
};

export type ActivityLogProps = {
  title?: JSX.Element;
  items: ActivityItem[];
  class?: string;
};

export function ActivityLog(props: ActivityLogProps) {
  return (
    <section class={`card pad${props.class ? ` ${props.class}` : ""}`}>
      <Show when={props.title}>
        <h3 class="sm">{props.title}</h3>
      </Show>
      <div class="acty">
        <For each={props.items}>
          {(item) => (
            <div>
              <b>
                {item.who} · {item.when}
              </b>
              <div>{item.what}</div>
              <Show when={item.detail}>
                <div>{item.detail}</div>
              </Show>
            </div>
          )}
        </For>
      </div>
    </section>
  );
}