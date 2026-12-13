import { For, Show, type JSX } from "solid-js";
import { Icon } from "./Icon";

export type PostingLine = {
  id: string;
  text: JSX.Element;
};

export type PostingPreviewProps = {
  title?: JSX.Element;
  lines: PostingLine[];
  class?: string;
};

export function PostingPreview(props: PostingPreviewProps) {
  return (
    <section class={`card pad${props.class ? ` ${props.class}` : ""}`}>
      <Show when={props.title}>
        <h3 class="sm">{props.title}</h3>
      </Show>
      <div class="post">
        <For each={props.lines}>
          {(line) => (
            <div class="pl">
              <Icon name="ui-arrow-right" size={16} />
              <span>{line.text}</span>
            </div>
          )}
        </For>
      </div>
    </section>
  );
}