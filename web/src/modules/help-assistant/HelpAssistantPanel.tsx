import { useLocation, A } from "@solidjs/router";
import { createEffect, createSignal, For, onCleanup, Show } from "solid-js";
import { Portal } from "solid-js/web";
import { extractAttachment, type ExtractedAttachment } from "./extractAttachment";
import {
  formatEntityMention,
  searchCopilotEntities,
  type CopilotEntityRef,
} from "./helpApi";
import { BaikoPrivacyGate } from "./baiko/BaikoPrivacyGate";
import { PendingDraftStrip } from "./baiko/PendingDraftStrip";
import { createBaikoVoice } from "./baikoVoice";
import { HelpChatThread } from "./HelpChatThread";
import { suggestedPrompts } from "./helpRouteContext";
import {
  filterMentionCatalog,
  type MentionCatalogItem,
  type MentionPickerRow,
} from "./mentionCatalog";
import type { useHelpAssistant } from "./useHelpAssistant";

const COMPACT_MQ = "(max-width: 1023px)";

type Assistant = ReturnType<typeof useHelpAssistant>;

function activeMention(text: string, caret: number): { start: number; query: string } | null {
  const before = text.slice(0, caret);
  const at = before.lastIndexOf("@");
  if (at < 0) return null;
  if (at > 0 && !/\s/.test(before[at - 1]!)) return null;
  const frag = before.slice(at + 1);
  if (frag.includes("]") || /\s{2,}/.test(frag)) return null;
  if (frag.startsWith("[")) return null;
  return { start: at, query: frag };
}

function catalogRows(query: string): MentionPickerRow[] {
  return filterMentionCatalog(query).map((item) => ({ source: "catalog" as const, item }));
}

function entityRows(entities: CopilotEntityRef[]): MentionPickerRow[] {
  return entities.map((item) => ({ source: "entity" as const, item }));
}

export function HelpAssistantPanel(props: {
  open: boolean;
  onClose: () => void;
  assistant: Assistant;
}) {
  const loc = useLocation();
  const [draft, setDraft] = createSignal("");
  const [pendingFiles, setPendingFiles] = createSignal<ExtractedAttachment[]>([]);
  const [extracting, setExtracting] = createSignal(false);
  const [extractError, setExtractError] = createSignal("");
  const [mentionOpen, setMentionOpen] = createSignal(false);
  const [mentionItems, setMentionItems] = createSignal<MentionPickerRow[]>([]);
  const [mentionIndex, setMentionIndex] = createSignal(0);
  const [mentionStart, setMentionStart] = createSignal(0);
  let scrollEl: HTMLDivElement | undefined;
  let inputEl: HTMLTextAreaElement | undefined;
  let fileInput: HTMLInputElement | undefined;
  let photoInput: HTMLInputElement | undefined;
  let mentionTimer: number | undefined;

  const voice = createBaikoVoice({
    busy: () => props.assistant.busy(),
    onTranscript: (text) => {
      setDraft((prev) => {
        const base = prev.trim();
        return base ? `${base} ${text}` : text;
      });
      queueMicrotask(() => inputEl?.focus());
    },
  });

  createEffect(() => {
    if (props.open) {
      queueMicrotask(() => inputEl?.focus());
      props.assistant.refreshAIConfig();
      void props.assistant.refreshSessions();
      // Phone: chat first — do not force history open over the composer (S3.2/S3.3).
      if (typeof window !== "undefined" && window.matchMedia(COMPACT_MQ).matches) {
        props.assistant.setSessionsOpen(false);
      }
    }
  });

  createEffect(() => {
    props.assistant.messages();
    props.assistant.streamingText();
    queueMicrotask(() => {
      if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
    });
  });

  onCleanup(() => {
    if (mentionTimer) window.clearTimeout(mentionTimer);
  });

  const submit = () => {
    const q = draft().trim();
    const files = pendingFiles();
    if (!q && !files.length) return;
    setMentionOpen(false);
    props.assistant.ask(q, files);
    setDraft("");
    setPendingFiles([]);
    setExtractError("");
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      if (mentionOpen()) {
        setMentionOpen(false);
        return;
      }
      if (props.assistant.maximized()) {
        props.assistant.setMaximized(false);
        return;
      }
      props.onClose();
    }
  };

  const scheduleMentionSearch = (text: string, caret: number) => {
    const active = activeMention(text, caret);
    if (!active) {
      setMentionOpen(false);
      setMentionItems([]);
      return;
    }
    setMentionStart(active.start);
    const q = active.query;

    // Bare "@" or short local filter: show catalog immediately (no API wait).
    const local = catalogRows(q);
    if (q.trim().length < 1) {
      setMentionItems(local);
      setMentionIndex(0);
      setMentionOpen(local.length > 0);
      return;
    }

    // Show catalog matches right away while entity search runs.
    if (local.length > 0) {
      setMentionItems(local);
      setMentionIndex(0);
      setMentionOpen(true);
    }

    if (mentionTimer) window.clearTimeout(mentionTimer);
    mentionTimer = window.setTimeout(() => {
      void (async () => {
        const typeMatch = /^([a-z_]+):(.*)$/i.exec(q.trim());
        const type = typeMatch?.[1];
        const searchQ = (typeMatch?.[2] ?? q).trim() || (type ? type : q);
        const entities = await searchCopilotEntities(searchQ, type || undefined);
        const merged = [...catalogRows(q), ...entityRows(entities)];
        setMentionItems(merged);
        setMentionIndex(0);
        setMentionOpen(merged.length > 0);
      })();
    }, 180);
  };

  const replaceMentionFragment = (replacement: string, caretAfter?: number) => {
    const el = inputEl;
    const text = draft();
    const caret = el?.selectionStart ?? text.length;
    const active = activeMention(text, caret) ?? { start: mentionStart(), query: "" };
    const next = text.slice(0, active.start) + replacement + text.slice(caret);
    setDraft(next);
    setMentionOpen(false);
    queueMicrotask(() => {
      if (!inputEl) return;
      const pos = caretAfter ?? active.start + replacement.length;
      inputEl.focus();
      inputEl.setSelectionRange(pos, pos);
      // If we left an @type: prefix, keep the picker open for the next search.
      scheduleMentionSearch(next, pos);
    });
  };

  const insertCatalogItem = (item: MentionCatalogItem) => {
    if (item.keepAtPrefix) {
      const token = `@${item.insert}`;
      replaceMentionFragment(token);
      return;
    }
    replaceMentionFragment(item.insert);
  };

  const insertMention = (entity: CopilotEntityRef) => {
    const token = formatEntityMention(entity) + " ";
    replaceMentionFragment(token);
  };

  const pickMentionRow = (row: MentionPickerRow) => {
    if (row.source === "catalog") insertCatalogItem(row.item);
    else insertMention(row.item);
  };

  const onFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    setExtracting(true);
    setExtractError("");
    try {
      const next: ExtractedAttachment[] = [...pendingFiles()];
      for (const file of Array.from(list).slice(0, 4)) {
        const extracted = await extractAttachment(file);
        next.push(extracted);
      }
      setPendingFiles(next.slice(0, 4));
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : "Could not read file.");
    } finally {
      setExtracting(false);
      if (fileInput) fileInput.value = "";
    }
  };

  const [compactLayout, setCompactLayout] = createSignal(
    typeof window !== "undefined" && window.matchMedia(COMPACT_MQ).matches,
  );

  createEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia(COMPACT_MQ);
    const sync = () => setCompactLayout(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    onCleanup(() => mq.removeEventListener?.("change", sync));
  });

  const panelStyle = () => {
    // Phone / tablet / small laptop + PWA: full-width bottom sheet (not a tiny floating card).
    if (compactLayout()) {
      return {
        left: "0",
        right: "0",
        top: "auto",
        bottom: "0",
        width: "100%",
        height: "min(96dvh, calc(100dvh - env(safe-area-inset-top, 0px)))",
        "max-height": "calc(100dvh - env(safe-area-inset-top, 0px))",
        transform: "none",
        "border-bottom-left-radius": "0",
        "border-bottom-right-radius": "0",
        "padding-bottom": "env(safe-area-inset-bottom, 0px)",
      };
    }
    if (props.assistant.maximized()) {
      return {
        width: "min(72rem, calc(100vw - 2rem))",
        height: "min(48rem, calc(100dvh - 2rem))",
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        right: "auto",
        bottom: "auto",
        "max-height": "none",
      };
    }
    return {
      width: "min(26rem, calc(100vw - 2rem))",
      right: "1rem",
      bottom: "calc(5.25rem + env(safe-area-inset-bottom, 0px))",
      "max-height": "min(36rem, calc(100dvh - 7rem))",
      left: "auto",
      top: "auto",
      transform: "none",
      height: "auto",
    };
  };

  const rowBadge = (row: MentionPickerRow) =>
    row.source === "catalog" ? row.item.badge : row.item.type;
  const rowLabel = (row: MentionPickerRow) =>
    row.source === "catalog" ? row.item.label : row.item.label;
  const rowHint = (row: MentionPickerRow) =>
    row.source === "catalog"
      ? row.item.hint
      : [row.item.code, row.item.extra].filter(Boolean).join(" · ");

  return (
    <Show when={props.open}>
      <Portal>
      <div
        class="fixed inset-0 z-[70] bg-slate-900/40" // ui-rules-ignore — Baiko panel overlay; Modal/Drawer not used for this chrome
        role="presentation"
        onClick={props.onClose}
      />
      <section
        class="baiko-root erp-surface fixed z-[71] flex overflow-hidden border border-stroke shadow-2xl" // ui-rules-ignore — panel chrome
        classList={{ "rounded-t-2xl": compactLayout(), "rounded-2xl": !compactLayout() }}
        style={panelStyle()}
        role="dialog"
        aria-modal="true"
        aria-label="Baiko"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKey}
      >
        <Show when={compactLayout()}>
          <div class="absolute left-1/2 top-1.5 z-[2] h-1 w-10 -translate-x-1/2 rounded-full bg-slate-300" aria-hidden="true" />
        </Show>
        <Show when={props.assistant.sessionsOpen() && !compactLayout()}>
          <aside class="flex w-56 shrink-0 flex-col border-r border-stroke bg-slate-50/80">
            <div class="flex items-center justify-between border-b border-stroke px-3 py-2">
              <span class="text-xs font-semibold uppercase tracking-wide text-text-secondary">History</span>
              <button
                type="button"
                class="inline-flex min-h-[44px] items-center rounded-lg px-2 text-sm text-text-secondary hover:bg-slate-100"
                onClick={() => props.assistant.setSessionsOpen(false)}
              >
                Close
              </button>
            </div>
            <div class="flex-1 overflow-y-auto p-2">
              <For
                each={props.assistant.sessions()}
                fallback={<p class="px-2 py-3 text-sm text-text-secondary">No chats yet.</p>}
              >
                {(s) => (
                  <div class="mb-1 flex items-start gap-1 rounded-md hover:bg-white">
                    <button
                      type="button"
                      class="min-h-[44px] min-w-0 flex-1 truncate px-2 text-left text-sm text-text-primary"
                      onClick={() => void props.assistant.loadSession(s.id)}
                    >
                      {s.title || "Untitled"}
                    </button>
                    <button
                      type="button"
                      class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center text-sm text-text-secondary hover:text-red-600"
                      aria-label="Delete chat"
                      onClick={() => void props.assistant.removeSession(s.id)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </For>
            </div>
          </aside>
        </Show>
        <Show when={props.assistant.sessionsOpen() && compactLayout()}>
          <div
            class="absolute inset-0 z-[2] flex flex-col justify-end bg-slate-900/30"
            role="presentation"
            onClick={() => props.assistant.setSessionsOpen(false)}
          >
            <div
              class="flex max-h-[70%] flex-col rounded-t-2xl border border-stroke bg-white shadow-xl"
              role="dialog"
              aria-modal="true"
              aria-label="Chat history"
              onClick={(e) => e.stopPropagation()}
            >
              <div class="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-300" aria-hidden="true" />
              <div class="flex items-center justify-between px-3 py-2">
                <span class="text-sm font-semibold text-text-primary">History</span>
                <button
                  type="button"
                  class="inline-flex min-h-[44px] items-center px-2 text-sm text-text-secondary"
                  onClick={() => props.assistant.setSessionsOpen(false)}
                >
                  Close
                </button>
              </div>
              <div class="flex-1 overflow-y-auto p-2 pb-4">
                <For
                  each={props.assistant.sessions()}
                  fallback={<p class="px-2 py-3 text-sm text-text-secondary">No chats yet.</p>}
                >
                  {(s) => (
                    <button
                      type="button"
                      class="mb-1 flex min-h-[44px] w-full items-center truncate rounded-lg px-3 text-left text-sm text-text-primary hover:bg-slate-100"
                      onClick={() => {
                        void props.assistant.loadSession(s.id);
                        props.assistant.setSessionsOpen(false);
                      }}
                    >
                      {s.title || "Untitled"}
                    </button>
                  )}
                </For>
              </div>
            </div>
          </div>
        </Show>

        <div class="flex min-h-0 min-w-0 flex-1 flex-col">
          <BaikoPrivacyGate onDataDeleted={() => props.assistant.newChat()}>
          <header class="flex shrink-0 items-center justify-between gap-2 border-b border-stroke px-3 py-2.5 sm:px-4 sm:py-3">
            <div class="flex min-w-0 items-center gap-2">
              <button
                type="button"
                class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-2 text-sm text-text-secondary hover:bg-slate-100"
                aria-label="History"
                onClick={() => {
                  props.assistant.setSessionsOpen(true);
                  void props.assistant.refreshSessions();
                }}
              >
                History
              </button>
              <div class="min-w-0">
                <h2 class="text-sm font-semibold text-text-primary">Baiko</h2>
                <Show when={!compactLayout()}>
                  <p class="text-xs text-text-secondary">
                    {props.assistant.aiEnabled() ? "Ask, look up, or draft an action" : "In-app help"}
                  </p>
                </Show>
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-1">
              <button
                type="button"
                class="inline-flex min-h-[44px] items-center justify-center rounded-lg px-2 text-sm text-text-secondary hover:bg-slate-100"
                aria-label="New chat"
                onClick={() => props.assistant.newChat()}
              >
                New
              </button>
              <A
                href="/app/baiko"
                class="inline-flex min-h-[44px] items-center rounded-lg px-2 text-xs text-text-secondary hover:bg-slate-100 sm:text-sm"
                onClick={() => props.onClose()}
              >
                Open full page
              </A>
              <Show when={!compactLayout()}>
                <button
                  type="button"
                  class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-2 text-xs text-text-secondary hover:bg-slate-100"
                  aria-label={props.assistant.maximized() ? "Restore" : "Maximize"}
                  onClick={() => props.assistant.setMaximized(!props.assistant.maximized())}
                >
                  {props.assistant.maximized() ? "Restore" : "Max"}
                </button>
              </Show>
              <button
                type="button"
                class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-sm text-text-secondary hover:bg-slate-100 hover:text-text-primary"
                aria-label="Close"
                onClick={props.onClose}
              >
                Close
              </button>
            </div>
          </header>
          <div class="sr-only" aria-live="polite">
            {voice.statusLine() || voice.voiceError() || extractError()}
          </div>

          <div ref={scrollEl} class="flex-1 overflow-y-auto px-4 py-3">
            <Show
              when={props.assistant.messages().length > 0}
              fallback={
                <div class="space-y-3 text-sm text-text-secondary">
                  <p>
                    Ask a question, type <span class="font-medium text-text-primary">@</span> for
                    commands, tools, topics, or records, or attach a file.
                  </p>
                  <p class="text-xs font-medium uppercase tracking-wide text-text-secondary">Try asking</p>
                  <div class="flex flex-wrap gap-2">
                    <For each={suggestedPrompts(loc.pathname)}>
                      {(prompt) => (
                        <button
                          type="button"
                          class="rounded-full border border-stroke bg-white px-3 py-1 text-xs text-text-primary hover:border-brand-300 hover:bg-brand-50"
                          onClick={() => props.assistant.ask(prompt)}
                        >
                          {prompt}
                        </button>
                      )}
                    </For>
                    <button
                      type="button"
                      class="rounded-full border border-stroke bg-white px-3 py-1 text-xs text-text-primary hover:border-brand-300 hover:bg-brand-50"
                      onClick={() => {
                        const v = "@";
                        setDraft(v);
                        queueMicrotask(() => {
                          inputEl?.focus();
                          inputEl?.setSelectionRange(v.length, v.length);
                          scheduleMentionSearch(v, v.length);
                        });
                      }}
                    >
                      Browse @ menu
                    </button>
                  </div>
                </div>
              }
            >
              <HelpChatThread
                messages={props.assistant.messages()}
                pathname={loc.pathname}
                onAsk={(text) => props.assistant.ask(text)}
                streamingText={props.assistant.streamingText()}
                liveSteps={props.assistant.liveSteps()}
                busy={props.assistant.busy()}
              />
            </Show>
          </div>

          <footer class="relative border-t border-stroke p-3">
            <Show when={props.assistant.pendingDraft()}>
              {(p) => (
                <div class="mb-2">
                  <PendingDraftStrip
                    typeLabel={p().typeLabel}
                    onContinue={() => inputEl?.focus()}
                    onCancel={() => props.assistant.cancelPendingDraft()}
                  />
                </div>
              )}
            </Show>
            <Show when={mentionOpen()}>
              <div class="absolute bottom-full left-3 right-3 z-10 mb-1 max-h-56 overflow-y-auto rounded-lg border border-stroke bg-white shadow-lg">
                <p class="sticky top-0 border-b border-stroke bg-slate-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-text-secondary">
                  Commands · tools · topics · records
                </p>
                <For each={mentionItems()}>
                  {(row, idx) => (
                    <button
                      type="button"
                      class={`flex w-full items-start gap-2 px-3 py-2 text-left text-xs hover:bg-brand-50 ${
                        idx() === mentionIndex() ? "bg-brand-50" : ""
                      }`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        pickMentionRow(row);
                      }}
                    >
                      <span class="rounded bg-slate-100 px-1.5 py-0.5 font-medium uppercase text-text-secondary">
                        {rowBadge(row)}
                      </span>
                      <span class="min-w-0 flex-1">
                        <span class="block truncate font-medium text-text-primary">{rowLabel(row)}</span>
                        <Show when={rowHint(row)}>
                          <span class="block truncate text-text-secondary">{rowHint(row)}</span>
                        </Show>
                      </span>
                    </button>
                  )}
                </For>
              </div>
            </Show>
            <Show when={pendingFiles().length || extractError() || voice.voiceError()}>
              <div class="mb-2 space-y-1">
                <div class="flex flex-wrap gap-1.5">
                  <For each={pendingFiles()}>
                    {(f, idx) => (
                      <span class="inline-flex items-center gap-1 rounded-md border border-stroke bg-slate-50 px-2 py-1 text-[11px] text-text-primary">
                        {f.name}
                        <button
                          type="button"
                          class="text-text-secondary hover:text-red-600"
                          aria-label="Remove file"
                          onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx()))}
                        >
                          ✕
                        </button>
                      </span>
                    )}
                  </For>
                </div>
                <Show when={extractError()}>
                  <p class="text-[11px] text-red-600">{extractError()}</p>
                </Show>
                <Show when={voice.voiceError()}>
                  <p class="text-[11px] text-red-600">{voice.voiceError()}</p>
                </Show>
              </div>
            </Show>
            <Show when={voice.recording()}>
              <p class="mb-2 text-sm font-medium text-brand-600">
                Listening… {voice.secondsLeft()}s left · tap Mic to stop
              </p>
            </Show>
            <form
              class="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <input
                ref={fileInput}
                type="file"
                class="hidden"
                multiple
                accept=".pdf,.doc,.docx,.xlsx,.xls,.csv,.txt,.md,.png,.jpg,.jpeg,.webp,application/pdf,image/*"
                onChange={(e) => void onFiles(e.currentTarget.files)}
              />
              <input
                ref={(el) => {
                  photoInput = el;
                  if (el) el.setAttribute("capture", "environment");
                }}
                type="file"
                class="hidden"
                accept="image/*"
                onChange={(e) => void onFiles(e.currentTarget.files)}
              />
              <button
                type="button"
                class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-stroke px-2 text-sm text-text-secondary hover:bg-slate-50 disabled:opacity-50"
                disabled={props.assistant.busy() || extracting() || voice.recording() || voice.voiceBusy()}
                title="Attach file or photo"
                aria-label="Attach file or photo"
                onClick={() => fileInput?.click()}
              >
                {extracting() ? "…" : "Attach"}
              </button>
              <Show when={compactLayout()}>
                <button
                  type="button"
                  class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-stroke px-2 text-sm text-text-secondary hover:bg-slate-50 disabled:opacity-50"
                  disabled={props.assistant.busy() || extracting() || voice.recording() || voice.voiceBusy()}
                  aria-label="Take photo"
                  onClick={() => photoInput?.click()}
                >
                  Photo
                </button>
              </Show>
              <Show when={props.assistant.voiceEnabled()}>
                <button
                  type="button"
                  class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-stroke px-2 text-sm hover:bg-slate-50 disabled:opacity-50"
                  classList={{
                    "bg-brand-600 text-white border-brand-600 hover:bg-brand-700": voice.recording(),
                    "text-text-secondary": !voice.recording(),
                  }}
                  disabled={props.assistant.busy() || extracting() || voice.voiceBusy()}
                  title={voice.recording() ? "Stop recording" : "Voice message"}
                  aria-label={voice.recording() ? "Stop recording" : "Start voice message"}
                  aria-pressed={voice.recording()}
                  onClick={voice.toggleRecording}
                >
                  {voice.voiceBusy() ? "…" : voice.recording() ? "Stop" : "Mic"}
                </button>
              </Show>
              <textarea
                ref={inputEl}
                rows={props.assistant.maximized() && !compactLayout() ? 3 : 2}
                class="min-h-[44px] min-w-0 flex-1 resize-none rounded-lg border border-stroke px-3 py-2 text-sm focus:border-brand-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-400"
                placeholder="Ask Baiko… (Enter to send)"
                aria-label="Message Baiko"
                value={draft()}
                disabled={props.assistant.busy() || voice.voiceBusy()}
                onInput={(e) => {
                  const v = e.currentTarget.value;
                  setDraft(v);
                  scheduleMentionSearch(v, e.currentTarget.selectionStart ?? v.length);
                }}
                onKeyDown={(e) => {
                  if (mentionOpen()) {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setMentionIndex((i) => Math.min(i + 1, Math.max(0, mentionItems().length - 1)));
                      return;
                    }
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setMentionIndex((i) => Math.max(0, i - 1));
                      return;
                    }
                    if (e.key === "Enter" || e.key === "Tab") {
                      const item = mentionItems()[mentionIndex()];
                      if (item) {
                        e.preventDefault();
                        pickMentionRow(item);
                        return;
                      }
                    }
                  }
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submit();
                  }
                }}
              />
              <button
                type="submit"
                class="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-brand-600 px-3 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                disabled={
                  props.assistant.busy() ||
                  extracting() ||
                  voice.recording() ||
                  voice.voiceBusy() ||
                  (!draft().trim() && !pendingFiles().length)
                }
              >
                <Show when={props.assistant.busy()}>
                  <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />
                </Show>
                {props.assistant.busy() ? "…" : "Send"}
              </button>
            </form>
          </footer>
          </BaikoPrivacyGate>
        </div>
      </section>
      </Portal>
    </Show>
  );
}
