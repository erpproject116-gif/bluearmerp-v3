import { useLocation, A } from "@solidjs/router";
import { createEffect, createSignal, For, onCleanup, Show } from "solid-js";
import { Portal } from "solid-js/web";
import "./baiko/baiko.css";
import { extractAttachment, type ExtractedAttachment } from "./extractAttachment";
import {
  formatEntityMention,
  searchCopilotEntities,
  type CopilotEntityRef,
} from "./helpApi";
import { BaikoPrivacyGate } from "./baiko/BaikoPrivacyGate";
import { Composer } from "./baiko/Composer";
import { HistoryList, HistorySheet } from "./baiko/HistorySheet";
import { BaikoStatusPill } from "./baiko/BaikoStates";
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
import { Button } from "../../ui/Button";
import { Icon } from "../../ui/Icon";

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

  const [voiceDraft, setVoiceDraft] = createSignal(false);
  const voice = createBaikoVoice({
    busy: () => props.assistant.busy(),
    onTranscript: (text) => {
      setDraft((prev) => {
        const base = prev.trim();
        return base ? `${base} ${text}` : text;
      });
      setVoiceDraft(true);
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
    setVoiceDraft(false);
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
          <div class="absolute left-1/2 top-1.5 z-20 h-1 w-10 -translate-x-1/2 rounded-full bg-panel-strong" aria-hidden="true" />
        </Show>
        <Show when={props.assistant.sessionsOpen() && !compactLayout()}>
          <aside class="flex w-56 shrink-0 flex-col border-r border-stroke bg-panel">
            <div class="flex items-center justify-between border-b border-stroke px-3 py-2">
              <span class="text-sm font-semibold uppercase tracking-wide text-text-secondary">History</span>
              <Button type="button" variant="ghost" size="sm" class="min-h-11" onClick={() => props.assistant.setSessionsOpen(false)}>
                Close
              </Button>
            </div>
            <HistoryList
              sessions={props.assistant.sessions()}
              activeId={props.assistant.sessionId()}
              onSelect={(id) => void props.assistant.loadSession(id)}
              onDelete={(id) => void props.assistant.removeSession(id)}
              search={false}
            />
          </aside>
        </Show>
        <HistorySheet
          open={props.assistant.sessionsOpen() && compactLayout()}
          onClose={() => props.assistant.setSessionsOpen(false)}
          sessions={props.assistant.sessions()}
          activeId={props.assistant.sessionId()}
          onSelect={(id) => void props.assistant.loadSession(id)}
          onDelete={(id) => void props.assistant.removeSession(id)}
        />

        <div class="flex min-h-0 min-w-0 flex-1 flex-col">
          <BaikoPrivacyGate onDataDeleted={() => props.assistant.newChat()}>
          <header class="flex shrink-0 items-center justify-between gap-2 border-b border-stroke px-3 py-2.5 sm:px-4 sm:py-3">
            <div class="flex min-w-0 items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="min-h-11"
                aria-label="History"
                onClick={() => {
                  props.assistant.setSessionsOpen(true);
                  void props.assistant.refreshSessions();
                }}
              >
                <Icon name="act-menu" size={20} />
                History
              </Button>
              <div class="min-w-0">
                <h2 class="text-sm font-semibold text-text-primary">Baiko</h2>
                <Show when={!compactLayout()}>
                  <p class="text-xs text-text-secondary">
                    {props.assistant.aiEnabled() ? "Ask, look up, or draft an action" : "In-app help"}
                  </p>
                </Show>
              </div>
            </div>
            <div class="mr-auto hidden sm:block">
              <BaikoStatusPill />
            </div>
            <div class="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="min-h-11"
                aria-label="New chat"
                onClick={() => props.assistant.newChat()}
              >
                New
              </Button>
              <A
                href="/app/baiko"
                class="inline-flex min-h-11 items-center rounded-lg px-2 text-sm text-text-secondary hover:bg-panel"
                onClick={() => props.onClose()}
              >
                Open full page
              </A>
              <Show when={!compactLayout()}>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  class="min-h-11"
                  aria-label={props.assistant.maximized() ? "Restore" : "Maximize"}
                  onClick={() => props.assistant.setMaximized(!props.assistant.maximized())}
                >
                  {props.assistant.maximized() ? "Restore" : "Max"}
                </Button>
              </Show>
              <Button type="button" variant="ghost" size="sm" class="min-h-11" aria-label="Close" onClick={props.onClose}>
                <Icon name="act-close" size={20} />
              </Button>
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
                  <p class="text-sm font-medium uppercase tracking-wide text-text-secondary">Try asking</p>
                  <div class="flex flex-wrap gap-2">
                    <For each={suggestedPrompts(loc.pathname)}>
                      {(prompt) => (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          class="min-h-11 rounded-full"
                          onClick={() => props.assistant.ask(prompt)}
                        >
                          {prompt}
                        </Button>
                      )}
                    </For>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      class="min-h-11 rounded-full"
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
                    </Button>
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
          <Show when={props.assistant.pendingDraft()}>
            {(p) => (
              <div class="mx-auto mb-2 max-w-3xl px-3">
                <PendingDraftStrip
                  typeLabel={p().typeLabel}
                  onContinue={() => inputEl?.focus()}
                  onCancel={() => props.assistant.cancelPendingDraft()}
                />
              </div>
            )}
          </Show>
          <Composer
            value={draft()}
            onInput={(v) => {
              setDraft(v);
              scheduleMentionSearch(v, v.length);
            }}
            onSubmit={submit}
            busy={props.assistant.busy()}
            voiceEnabled={props.assistant.voiceEnabled()}
            recording={voice.recording()}
            voiceBusy={voice.voiceBusy()}
            voiceError={voice.voiceError()}
            secondsLeft={voice.secondsLeft()}
            statusLine={voice.statusLine()}
            onHoldStart={() => void voice.startRecording()}
            onHoldEnd={() => voice.stopRecording()}
            onCancelVoice={() => voice.cancelRecording()}
            discardVoiceDraft={voiceDraft()}
            onDiscard={() => {
              setDraft("");
              setVoiceDraft(false);
            }}
            pendingFiles={pendingFiles()}
            onRemoveFile={(idx) => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
            extracting={extracting()}
            extractError={extractError()}
            onAttachFile={() => fileInput?.click()}
            onTakePhoto={() => photoInput?.click()}
            onChoosePhoto={() => photoInput?.click()}
            showCamera={compactLayout()}
            contextChips={[`On screen: ${loc.pathname.replace(/^\/app\/?/, "") || "Home"}`]}
            textareaRef={(el) => {
              inputEl = el;
            }}
            mentionSlot={() => (
              <Show when={mentionOpen()}>
                <div class="absolute bottom-full left-3 right-3 z-10 mb-1 max-h-56 overflow-y-auto rounded-lg border border-stroke bg-surface shadow-lg">
                  <p class="sticky top-0 border-b border-stroke bg-panel px-3 py-1.5 text-sm font-semibold uppercase tracking-wide text-text-secondary">
                    Commands · tools · topics · records
                  </p>
                  <For each={mentionItems()}>
                    {(row, idx) => (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        class={`h-auto w-full justify-start gap-2 whitespace-normal px-3 py-2 text-left ${
                          idx() === mentionIndex() ? "bg-brand-50" : ""
                        }`}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          pickMentionRow(row);
                        }}
                      >
                        <span class="rounded bg-panel px-1.5 py-0.5 font-medium uppercase text-text-secondary">
                          {rowBadge(row)}
                        </span>
                        <span class="min-w-0 flex-1">
                          <span class="block truncate font-medium text-text-primary">{rowLabel(row)}</span>
                          <Show when={rowHint(row)}>
                            <span class="block truncate text-text-secondary">{rowHint(row)}</span>
                          </Show>
                        </span>
                      </Button>
                    )}
                  </For>
                </div>
              </Show>
            )}
          />
          </BaikoPrivacyGate>
        </div>
      </section>
      </Portal>
    </Show>
  );
}
