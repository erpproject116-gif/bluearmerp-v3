import { For, Show } from "solid-js";
import { A } from "@solidjs/router";

export type BaikoSource = {
  label: string;
  tool?: string;
  detail?: string;
  href?: string;
};

export function SourcesList(props: { sources: BaikoSource[]; asOf?: string; maxChips?: number }) {
  const max = () => props.maxChips ?? 6;
  const shown = () => props.sources.slice(0, max());
  const more = () => Math.max(0, props.sources.length - max());

  return (
    <Show when={props.sources.length > 0}>
      <div class="baiko-src">
        <span class="baiko-k">Sources{props.asOf ? ` · as of ${props.asOf}` : ""}</span>
        <For each={shown()}>
          {(s) =>
            s.href ? (
              <A href={s.href} class="baiko-chip">
                <b>{s.label}</b>
                <Show when={s.detail}>
                  <span>{s.detail}</span>
                </Show>
              </A>
            ) : (
              <span class="baiko-chip">
                <b>{s.label}</b>
                <Show when={s.detail}>
                  <span>{s.detail}</span>
                </Show>
              </span>
            )
          }
        </For>
        <Show when={more() > 0}>
          <span class="baiko-chip">+{more()} more</span>
        </Show>
      </div>
    </Show>
  );
}
