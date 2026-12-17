import { For, Show } from "solid-js";

export type BaikoSource = {
  label: string;
  tool?: string;
  detail?: string;
  href?: string;
};

export function SourcesList(props: { sources: BaikoSource[] }) {
  return (
    <Show when={props.sources.length > 0}>
      <div class="rounded-xl border border-stroke bg-panel px-3 py-2 text-sm">
        <p class="m-0 mb-1.5 font-medium text-text-primary">Sources</p>
        <ul class="m-0 list-none space-y-1 p-0">
          <For each={props.sources}>
            {(s) => (
              <li class="text-text-secondary">
                <Show when={s.href} fallback={<span>{s.label || s.tool}</span>}>
                  <a class="text-brand-700 hover:underline" href={s.href}>
                    {s.label || s.tool}
                  </a>
                </Show>
                <Show when={s.detail}>
                  <span> · {s.detail}</span>
                </Show>
              </li>
            )}
          </For>
        </ul>
      </div>
    </Show>
  );
}
