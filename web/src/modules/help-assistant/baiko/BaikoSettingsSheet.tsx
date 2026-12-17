import { For, Show, createEffect, createSignal } from "solid-js";
import { Button } from "../../../ui/Button";
import { Icon } from "../../../ui/Icon";
import { deleteBaikoMemory, listBaikoMemory, type BaikoMemoryItem } from "../helpApi";

export function BaikoSettingsSheet(props: {
  open: boolean;
  onClose: () => void;
}) {
  const [items, setItems] = createSignal<BaikoMemoryItem[]>([]);
  const [loading, setLoading] = createSignal(false);
  const [note, setNote] = createSignal("");

  const load = async () => {
    setLoading(true);
    const res = await listBaikoMemory();
    setLoading(false);
    if (res.success && res.data?.items) setItems(res.data.items);
  };

  createEffect(() => {
    if (props.open) void load();
  });

  return (
    <Show when={props.open}>
      <div
        class="fixed inset-0 z-[70] bg-black/35" // ui-rules-ignore — Baiko settings sheet scrim
        role="presentation"
        onClick={() => props.onClose()}
      />
      <div
        class="fixed inset-x-0 bottom-0 z-[71] mx-auto flex max-h-[75dvh] max-w-lg flex-col rounded-t-2xl border border-stroke bg-surface shadow-2xl" // ui-rules-ignore — Baiko settings sheet
        role="dialog"
        aria-modal="true"
        aria-label="Baiko remembered notes"
        style={{ "padding-bottom": "env(safe-area-inset-bottom, 0px)" }}
      >
        <div class="mx-auto mt-2 h-1 w-10 rounded-full bg-panel-strong" aria-hidden="true" />
        <div class="flex items-center justify-between px-4 py-2">
          <p class="m-0 text-sm font-semibold text-text-primary">Remembered</p>
          <Button type="button" variant="ghost" size="sm" class="min-h-11" aria-label="Close" onClick={() => props.onClose()}>
            <Icon name="act-close" size={20} />
          </Button>
        </div>
        <div class="flex-1 overflow-y-auto px-3 pb-4">
          <Show when={loading()}>
            <p class="text-sm text-text-secondary">Loading…</p>
          </Show>
          <Show when={!loading() && items().length === 0}>
            <p class="text-sm text-text-secondary">No remembered notes yet.</p>
          </Show>
          <For each={items()}>
            {(m) => (
              <div class="mb-2 flex items-start gap-2 rounded-xl border border-stroke px-3 py-2">
                <div class="min-w-0 flex-1">
                  <p class="m-0 text-sm text-text-primary">{m.text}</p>
                  <p class="m-0 text-sm text-text-secondary">{m.scope}{m.created_at ? ` · ${m.created_at}` : ""}</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  class="!min-h-11 !min-w-11"
                  aria-label="Delete remembered note"
                  onClick={() =>
                    void deleteBaikoMemory(m.id).then(() => {
                      setNote("Removed.");
                      void load();
                    })
                  }
                >
                  <Icon name="act-delete" size={16} />
                </Button>
              </div>
            )}
          </For>
          <Show when={note()}>
            <p class="m-0 text-sm text-text-secondary">{note()}</p>
          </Show>
        </div>
      </div>
    </Show>
  );
}
