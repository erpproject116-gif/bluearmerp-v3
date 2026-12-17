import { For, Show, createEffect, createSignal } from "solid-js";
import { Button } from "../../../ui/Button";
import { fetchBaikoBriefing } from "../helpApi";

export function BriefingHome(props: {
  onAsk: (q: string) => void;
  chips?: Array<{ label: string; query: string; hint?: string }>;
}) {
  const [enabled, setEnabled] = createSignal(false);
  const [lines, setLines] = createSignal<string[]>([]);
  const [hints, setHints] = createSignal<Array<{ kind: string; reason: string; href?: string }>>([]);
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  createEffect(() => {
    void fetchBaikoBriefing().then((res) => {
      if (!res.success || !res.data) return;
      setEnabled(!!res.data.enabled);
      setLines(res.data.lines ?? []);
      setHints(res.data.hints ?? []);
    });
  });

  return (
    <div class="mx-auto max-w-3xl space-y-5">
      <div>
        <p class="m-0 text-2xl font-semibold tracking-tight text-text-primary">{greet}</p>
        <p class="mt-1 m-0 text-sm text-text-secondary">
          Ask Baiko about stock, money, or drafts. Nothing posts until you Approve.
        </p>
      </div>

      <Show when={enabled() && lines().length > 0}>
        <div class="baiko-brief">
          <p class="m-0 text-sm font-semibold text-text-primary">Morning briefing</p>
          <For each={lines()}>{(line) => <p class="m-0 text-sm text-text-primary">{line}</p>}</For>
          <Show when={hints().length > 0}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              class="min-h-11 w-fit"
              onClick={() => props.onAsk("Review suggested drafts and pending approvals")}
            >
              Review {hints().length} suggested draft{hints().length === 1 ? "" : "s"}
            </Button>
          </Show>
        </div>
      </Show>

      <Show when={props.chips && props.chips.length > 0}>
        <div class="baiko-quick">
          <For each={props.chips}>
            {(c) => (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                class="baiko-chip min-h-11 shrink-0"
                onClick={() => props.onAsk(c.query)}
              >
                {c.label}
              </Button>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
