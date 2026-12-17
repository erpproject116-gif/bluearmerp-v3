import { A, useLocation, useSearchParams } from "@solidjs/router";
import { createEffect, createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { createBaikoVoice } from "./baikoVoice";
import { BaikoPrivacyGate } from "./baiko/BaikoPrivacyGate";
import { phoneStarterChips } from "./baikoPhoneChips";
import { HelpChatThread } from "./HelpChatThread";
import { useHelpAssistantUi } from "./helpAssistantContext";
import { useHelpAssistant } from "./useHelpAssistant";
import { COPILOT_WORKFLOW_GROUPS, COPILOT_WORKFLOW_TILES } from "./copilotWorkflows";

/**
 * Full-page Baiko workspace: same ask/approve/session state as the drawer.
 * Workflow tiles send canned queries — no LLM invents tools.
 * Phone layout stays inside Baiko content (NAV LOCK).
 */
export default function CopilotWorkspacePage() {
  const loc = useLocation();
  const ui = useHelpAssistantUi();
  const localAssistant = useHelpAssistant(() => loc.pathname);
  const assistant = () => ui?.assistant ?? localAssistant;
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = createSignal("");
  /** Page-local history sheet — do not touch shared panel sessionsOpen (S3.3). */
  const [historyOpen, setHistoryOpen] = createSignal(false);
  const [offline, setOffline] = createSignal(typeof navigator !== "undefined" ? !navigator.onLine : false);
  let scrollEl: HTMLDivElement | undefined;
  let rootEl: HTMLDivElement | undefined;

  const voice = createBaikoVoice({
    busy: () => assistant().busy(),
    onTranscript: (text) => {
      setDraft((prev) => {
        const base = prev.trim();
        return base ? `${base} ${text}` : text;
      });
    },
  });

  onMount(() => {
    const a = assistant();
    a.refreshAIConfig();
    void a.refreshSessions();
    // S3.3: do NOT call a.setSessionsOpen(true)
    const sid = Number(searchParams.session);
    if (Number.isFinite(sid) && sid > 0) {
      void a.loadSession(sid);
    }
    const q = String(searchParams.q ?? "").trim();
    if (q) {
      setSearchParams({ q: undefined, session: searchParams.session });
      queueMicrotask(() => a.ask(q));
    }

    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    const vv = window.visualViewport;
    const syncKeyboard = () => {
      if (!rootEl || !vv) return;
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      rootEl.style.setProperty("--baiko-keyboard-inset", `${inset}px`);
    };
    vv?.addEventListener("resize", syncKeyboard);
    vv?.addEventListener("scroll", syncKeyboard);
    syncKeyboard();

    onCleanup(() => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      vv?.removeEventListener("resize", syncKeyboard);
      vv?.removeEventListener("scroll", syncKeyboard);
    });
  });
  // Note: onCleanup registered during onMount is valid in SolidJS.

  createEffect(() => {
    assistant().messages();
    assistant().streamingText();
    queueMicrotask(() => {
      if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
    });
  });

  const submit = () => {
    const q = draft().trim();
    if (!q) return;
    assistant().ask(q);
    setDraft("");
  };

  const openHistory = () => {
    setHistoryOpen(true);
    void assistant().refreshSessions();
  };

  return (
    <div
      ref={rootEl}
      class="baiko-root flex min-h-[28rem] flex-col bg-slate-50 md:flex-row"
      style={{
        height: "calc(100dvh - 3.5rem)",
        // Fallback when dvh unsupported (older browsers)
        "min-height": "calc(100vh - 3.5rem)",
        "padding-bottom": "var(--baiko-keyboard-inset, 0px)",
      }}
    >
      <aside class="hidden w-64 shrink-0 flex-col border-r border-stroke bg-white md:flex">
        <div class="flex items-center justify-between gap-2 border-b border-stroke px-3 py-3">
          <div>
            <p class="text-sm font-semibold text-text-primary">Baiko</p>
            <p class="text-xs text-text-secondary">Workspace</p>
          </div>
          <button
            type="button"
            class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-3 text-sm text-text-secondary hover:bg-slate-100"
            onClick={() => assistant().newChat()}
          >
            New chat
          </button>
        </div>
        <div class="flex-1 overflow-y-auto p-2">
          <p class="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-text-secondary">History</p>
          <For
            each={assistant().sessions()}
            fallback={<p class="px-2 py-2 text-sm text-text-secondary">No chats yet.</p>}
          >
            {(s) => (
              <button
                type="button"
                class="mb-0.5 flex min-h-[44px] w-full items-center truncate rounded-md px-3 text-left text-sm text-text-primary hover:bg-slate-100"
                onClick={() => void assistant().loadSession(s.id)}
              >
                {s.title || "Untitled"}
              </button>
            )}
          </For>
        </div>
        <p class="border-t border-stroke px-3 py-2 text-xs leading-snug text-text-secondary">
          Live company data · Approve before any change · Not BIR filing advice
        </p>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col bg-white">
        <BaikoPrivacyGate onDataDeleted={() => assistant().newChat()}>
        <header class="flex shrink-0 items-center justify-between gap-2 border-b border-stroke px-3 py-2 md:hidden">
          <button
            type="button"
            class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-3 text-sm font-medium text-text-primary hover:bg-slate-100"
            onClick={openHistory}
          >
            History
          </button>
          <button
            type="button"
            class="inline-flex min-h-[44px] items-center justify-center rounded-lg px-3 text-sm text-text-secondary hover:bg-slate-100"
            onClick={() => assistant().newChat()}
          >
            New chat
          </button>
        </header>

        <Show when={offline()}>
          <div class="border-b border-stroke bg-amber-50 px-4 py-2 text-sm text-amber-950" role="status">
            You are offline. Typing stays available; Baiko AI will wait until you reconnect.
          </div>
        </Show>
        <div class="sr-only" aria-live="polite">
          {voice.statusLine() || voice.voiceError()}
        </div>

        <div ref={scrollEl} class="flex-1 overflow-y-auto px-4 py-4 md:px-8">
          <Show
            when={assistant().messages().length > 0}
            fallback={
              <div class="mx-auto max-w-3xl space-y-6">
                <div>
                  <p class="text-2xl font-semibold tracking-tight text-text-primary">Baiko</p>
                  <p class="mt-1 text-sm text-text-secondary">
                    Ask questions, launch approve-to-act drafts, or open a work queue. Nothing posts money until you
                    Approve.
                  </p>
                </div>
                {/* Phone: large starter chips (S3.9). Desktop: full tile grid. */}
                <div class="grid gap-2 md:hidden">
                  <For each={phoneStarterChips()}>
                    {(tile) => (
                      <button
                        type="button"
                        class="min-h-[44px] rounded-xl border border-stroke bg-slate-50/80 px-4 py-3 text-left text-sm font-medium text-text-primary hover:border-brand-300 hover:bg-brand-50/40"
                        onClick={() => assistant().ask(tile.query)}
                      >
                        {tile.label}
                        <span class="mt-0.5 block text-xs font-normal text-text-secondary">{tile.hint}</span>
                      </button>
                    )}
                  </For>
                </div>
                <div class="hidden space-y-6 md:block">
                  <For each={[...COPILOT_WORKFLOW_GROUPS]}>
                    {(group) => (
                      <section class="space-y-2">
                        <h3 class="text-xs font-semibold uppercase tracking-wide text-text-secondary">{group}</h3>
                        <div class="grid gap-2 sm:grid-cols-2">
                          <For each={COPILOT_WORKFLOW_TILES.filter((t) => t.group === group)}>
                            {(tile) => (
                              <button
                                type="button"
                                class="rounded-xl border border-stroke bg-slate-50/80 px-3 py-3 text-left hover:border-brand-300 hover:bg-brand-50/40"
                                onClick={() => assistant().ask(tile.query)}
                              >
                                <span class="block text-sm font-medium text-text-primary">{tile.label}</span>
                                <span class="mt-0.5 block text-xs text-text-secondary">{tile.hint}</span>
                              </button>
                            )}
                          </For>
                        </div>
                      </section>
                    )}
                  </For>
                </div>
              </div>
            }
          >
            <div class="mx-auto max-w-3xl">
              <HelpChatThread
                messages={assistant().messages()}
                pathname="/app/baiko"
                onAsk={(text) => assistant().ask(text)}
                streamingText={assistant().streamingText()}
                liveSteps={assistant().liveSteps()}
                busy={assistant().busy()}
              />
            </div>
          </Show>
        </div>

        <footer
          class="sticky bottom-0 border-t border-stroke bg-white px-4 py-3 md:px-8"
          style={{ "padding-bottom": "max(0.75rem, env(safe-area-inset-bottom, 0px))" }}
        >
          <Show when={voice.voiceError()}>
            <p class="mx-auto mb-2 max-w-3xl text-sm text-red-600">{voice.voiceError()}</p>
          </Show>
          <Show when={voice.recording()}>
            <p class="mx-auto mb-2 max-w-3xl text-sm font-medium text-brand-600">
              Listening… {voice.secondsLeft()}s left · tap Mic to stop
            </p>
          </Show>
          <form
            class="mx-auto flex max-w-3xl items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <Show when={assistant().voiceEnabled()}>
              <button
                type="button"
                class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-stroke px-3 text-sm hover:bg-slate-50 disabled:opacity-50"
                classList={{
                  "bg-brand-600 text-white border-brand-600 hover:bg-brand-700": voice.recording(),
                  "text-text-secondary": !voice.recording(),
                }}
                disabled={assistant().busy() || voice.voiceBusy()}
                aria-label={voice.recording() ? "Stop recording" : "Start voice message"}
                aria-pressed={voice.recording()}
                onClick={voice.toggleRecording}
              >
                {voice.voiceBusy() ? "…" : voice.recording() ? "Stop" : "Mic"}
              </button>
            </Show>
            <textarea
              rows={2}
              class="min-h-[44px] min-w-0 flex-1 resize-none rounded-xl border border-stroke px-3 py-2.5 text-sm focus:border-brand-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-400"
              placeholder="Ask Baiko… (Enter to send)"
              aria-label="Message Baiko"
              value={draft()}
              disabled={assistant().busy() || voice.voiceBusy()}
              onInput={(e) => setDraft(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
            />
            <button
              type="submit"
              class="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
              disabled={assistant().busy() || voice.recording() || voice.voiceBusy() || !draft().trim()}
            >
              Send
            </button>
          </form>
          <p class="mx-auto mt-2 max-w-3xl text-xs text-text-secondary">
            <A href="/app/documentation" class="underline hover:text-text-primary">
              Help & guides
            </A>
            {" · "}
            Guides and live tools only — Baiko will not invent numbers.
          </p>
        </footer>
        </BaikoPrivacyGate>
      </div>

      {/* Phone history bottom sheet (S3.2) */}
      <Show when={historyOpen()}>
        <div
          class="fixed inset-0 z-[60] bg-slate-900/40 md:hidden"
          role="presentation"
          onClick={() => setHistoryOpen(false)}
        />
        <div
          class="fixed inset-x-0 bottom-0 z-[61] flex max-h-[70dvh] flex-col rounded-t-2xl border border-stroke bg-white shadow-2xl md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Chat history"
          style={{ "padding-bottom": "env(safe-area-inset-bottom, 0px)" }}
        >
          <div class="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-300" aria-hidden="true" />
          <div class="flex items-center justify-between px-4 py-2">
            <p class="text-sm font-semibold text-text-primary">History</p>
            <button
              type="button"
              class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-sm text-text-secondary hover:bg-slate-100"
              aria-label="Close history"
              onClick={() => setHistoryOpen(false)}
            >
              Close
            </button>
          </div>
          <div class="flex-1 overflow-y-auto px-2 pb-4">
            <For
              each={assistant().sessions()}
              fallback={<p class="px-3 py-4 text-sm text-text-secondary">No chats yet.</p>}
            >
              {(s) => (
                <button
                  type="button"
                  class="mb-1 flex min-h-[44px] w-full items-center truncate rounded-lg px-3 text-left text-sm text-text-primary hover:bg-slate-100"
                  onClick={() => {
                    void assistant().loadSession(s.id);
                    setHistoryOpen(false);
                  }}
                >
                  {s.title || "Untitled"}
                </button>
              )}
            </For>
          </div>
        </div>
      </Show>
    </div>
  );
}

/** Test helper: full page must not force shared sessionsOpen. */
export function shouldForceSharedSessionsOpen(): boolean {
  return false;
}
