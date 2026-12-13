import { For, Show, type JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Icon } from "./Icon";

export type ChainDoc = {
  id: string;
  href?: string;
  title: JSX.Element;
  detail?: JSX.Element;
  state: "done" | "now" | "todo";
};

export type DocumentChainProps = {
  docs: ChainDoc[];
  empty?: JSX.Element;
  class?: string;
};

function ChainCard(props: { doc: ChainDoc }) {
  const inner = (
    <>
      <Icon name="ui-document" size={20} />
      <span>
        <b>{props.doc.title}</b>
        <Show when={props.doc.detail}>
          <small>{props.doc.detail}</small>
        </Show>
      </span>
    </>
  );
  const cls = () => `cd ${props.doc.state}`;
  if (props.doc.href && props.doc.state !== "todo") {
    return (
      <A href={props.doc.href} class={cls()}>
        {inner}
      </A>
    );
  }
  return <div class={cls()}>{inner}</div>;
}

export function DocumentChain(props: DocumentChainProps) {
  return (
    <div class={`card chain${props.class ? ` ${props.class}` : ""}`}>
      <Show
        when={props.docs.length > 0}
        fallback={props.empty ?? <span class="cd todo">No documents yet</span>}
      >
        <For each={props.docs}>
          {(doc, i) => (
            <>
              <Show when={i() > 0}>
                <Icon class="arr" name="ui-chevron-right" size={16} />
              </Show>
              <ChainCard doc={doc} />
            </>
          )}
        </For>
      </Show>
    </div>
  );
}