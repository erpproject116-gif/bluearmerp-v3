import { Show, type JSX } from "solid-js";

export type PageHeaderProps = {
  crumb?: JSX.Element;
  title: JSX.Element;
  why?: JSX.Element;
  status?: JSX.Element;
  acts?: JSX.Element;
  class?: string;
};

/** Document / page intro — title is a div (shell owns the page h1). */
export function PageHeader(props: PageHeaderProps) {
  return (
    <header class={`ph${props.class ? ` ${props.class}` : ""}`}>
      <div>
        <Show when={props.crumb}>
          <div class="crumb">{props.crumb}</div>
        </Show>
        <div class="title">
          {props.title}
          <Show when={props.status}>{props.status}</Show>
        </div>
        <Show when={props.why}>
          <div class="why">{props.why}</div>
        </Show>
      </div>
      <Show when={props.acts}>
        <div class="acts">{props.acts}</div>
      </Show>
    </header>
  );
}