import { For, Show, createMemo, createSignal } from "solid-js";
import { Button } from "../../../ui/Button";
import { Icon } from "../../../ui/Icon";
import { SearchField } from "../../../ui/SearchField";
import type { CopilotSessionSummary } from "../helpApi";

export type MemoryItem = { id: number; text: string; scope: string; created_at?: string };

function dayKey(iso: string): "today" | "yesterday" | "older" {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "older";
  const manila = new Date(d.toLocaleString("en-US", { timeZone: "Asia/Manila" }));
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" }));
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startY = new Date(startToday);
  startY.setDate(startY.getDate() - 1);
  const day = new Date(manila.getFullYear(), manila.getMonth(), manila.getDate());
  if (day.getTime() === startToday.getTime()) return "today";
  if (day.getTime() === startY.getTime()) return "yesterday";
  return "older";
}

export function HistoryList(props: {
  sessions: CopilotSessionSummary[];
  activeId?: number;
  onSelect: (id: number) => void;
  onDelete?: (id: number) => void;
  memoryItems?: MemoryItem[];
  onDeleteMemory?: (id: number) => void;
  retentionNote?: string;
  search?: boolean;
}) {
  const [q, setQ] = createSignal("");
  const filtered = createMemo(() => {
    const needle = q().trim().toLowerCase();
    if (!needle) return props.sessions;
    return props.sessions.filter((s) => (s.title || "").toLowerCase().includes(needle));
  });
  const groups = createMemo(() => {
    const g: Record<"today" | "yesterday" | "older", CopilotSessionSummary[]> = {
      today: [],
      yesterday: [],
      older: [],
    };
    for (const s of filtered()) {
      g[dayKey(s.updated_at || s.created_at)].push(s);
    }
    return g;
  });

  const renderGroup = (label: string, rows: CopilotSessionSummary[]) => (
    <Show when={rows.length > 0}>
      <p class="baiko-hist-grp">{label}</p>
      <For each={rows}>
        {(s) => (
          <div class="flex items-stretch gap-1 px-1">
            <button // ui-rules-ignore — history row chrome
              type="button"
              class={`baiko-hist-item flex-1${props.activeId === s.id ? " baiko-on" : ""}`}
              onClick={() => props.onSelect(s.id)}
            >
              <span class="block truncate">{s.title || "Untitled"}</span>
            </button>
                <Show when={props.onDelete}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="!min-h-11 !min-w-11 shrink-0"
                aria-label="Delete chat"
                onClick={() => props.onDelete?.(s.id)}
              >
                <Icon name="act-delete" size={16} />
              </Button>
            </Show>
          </div>
        )}
      </For>
    </Show>
  );

  return (
    <div class="flex min-h-0 flex-1 flex-col">
      <Show when={props.search !== false}>
        <div class="px-3 py-2">
          <SearchField value={q()} onInput={setQ} placeholder="Search chats" />
        </div>
      </Show>
      <div class="flex-1 overflow-y-auto pb-2">
        {renderGroup("Today", groups().today)}
        {renderGroup("Yesterday", groups().yesterday)}
        {renderGroup("Older", groups().older)}
        <Show when={filtered().length === 0}>
          <p class="px-3 py-4 text-sm text-text-secondary">No chats yet.</p>
        </Show>
        <Show when={(props.memoryItems?.length ?? 0) > 0}>
          <p class="baiko-hist-grp">Remembered</p>
          <For each={props.memoryItems}>
            {(m) => (
              <div class="flex items-stretch gap-1 px-1">
                <div class="baiko-hist-item flex-1">
                  <span class="block truncate">{m.text}</span>
                  <span class="baiko-hist-sub">{m.scope}</span>
                </div>
                <Show when={props.onDeleteMemory}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    class="!min-h-11 !min-w-11 shrink-0"
                    aria-label="Delete remembered note"
                    onClick={() => props.onDeleteMemory?.(m.id)}
                  >
                    <Icon name="act-delete" size={16} />
                  </Button>
                </Show>
              </div>
            )}
          </For>
        </Show>
      </div>
      <Show when={props.retentionNote}>
        <p class="border-t border-stroke px-3 py-2 text-sm text-text-secondary">{props.retentionNote}</p>
      </Show>
    </div>
  );
}

export function HistorySheet(props: {
  open: boolean;
  onClose: () => void;
  sessions: CopilotSessionSummary[];
  activeId?: number;
  onSelect: (id: number) => void;
  onDelete?: (id: number) => void;
  memoryItems?: MemoryItem[];
  onDeleteMemory?: (id: number) => void;
  retentionNote?: string;
}) {
  return (
    <Show when={props.open}>
      <div
        class="fixed inset-0 z-[60] bg-black/35 md:hidden" // ui-rules-ignore — history sheet scrim
        role="presentation"
        onClick={() => props.onClose()}
      />
      <div
        class="fixed inset-x-0 bottom-0 z-[61] flex max-h-[70dvh] flex-col rounded-t-2xl border border-stroke bg-surface shadow-2xl md:hidden" // ui-rules-ignore — history sheet
        role="dialog"
        aria-modal="true"
        aria-label="Chat history"
        style={{ "padding-bottom": "env(safe-area-inset-bottom, 0px)" }}
      >
        <div class="mx-auto mt-2 h-1 w-10 rounded-full bg-panel-strong" aria-hidden="true" />
        <div class="flex items-center justify-between px-4 py-2">
          <p class="m-0 text-sm font-semibold text-text-primary">History</p>
          <Button type="button" variant="ghost" size="sm" class="min-h-11" aria-label="Close history" onClick={() => props.onClose()}>
            <Icon name="act-close" size={20} />
          </Button>
        </div>
        <HistoryList
          sessions={props.sessions}
          activeId={props.activeId}
          onSelect={(id) => {
            props.onSelect(id);
            props.onClose();
          }}
          onDelete={props.onDelete}
          memoryItems={props.memoryItems}
          onDeleteMemory={props.onDeleteMemory}
          retentionNote={props.retentionNote}
        />
      </div>
    </Show>
  );
}
