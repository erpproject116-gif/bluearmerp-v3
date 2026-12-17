import { A, useLocation, useSearchParams } from "@solidjs/router";
import { createEffect, createSignal, For, onCleanup, onMount, Show } from "solid-js";
import "./baiko/baiko.css";
import { createBaikoVoice } from "./baikoVoice";
import { BaikoPrivacyGate } from "./baiko/BaikoPrivacyGate";
import { BriefingHome } from "./baiko/BriefingHome";
import { Composer } from "./baiko/Composer";
import { HistoryList, HistorySheet } from "./baiko/HistorySheet";
import { BaikoBanner, BaikoStatusPill } from "./baiko/BaikoStates";
import { BaikoSettingsSheet } from "./baiko/BaikoSettingsSheet";
import { PendingDraftStrip } from "./baiko/PendingDraftStrip";
import { phoneStarterChips } from "./baikoPhoneChips";
import { HelpChatThread } from "./HelpChatThread";
import { useHelpAssistantUi } from "./helpAssistantContext";
import { useHelpAssistant } from "./useHelpAssistant";
import { COPILOT_WORKFLOW_GROUPS, COPILOT_WORKFLOW_TILES } from "./copilotWorkflows";
import { Button } from "../../ui/Button";
import { Icon } from "../../ui/Icon";
import { fetchCopilotConfig, listBaikoMemory, type BaikoMemoryItem } from "./helpApi";

/**
 * Full-page Baiko workspace: same ask/approve/session state as the drawer.
 * Phone layout stays inside Baiko content (NAV LOCK).
 */
export default function CopilotWorkspacePage() {
  const loc = useLocation();
  const ui = useHelpAssistantUi();
  const localAssistant = useHelpAssistant(() => loc.pathname);
  const assistant = () => ui?.assistant ?? localAssistant;
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = createSignal("");
  const [historyOpen, setHistoryOpen] = createSignal(false);
  const [settingsOpen, setSettingsOpen] = createSignal(false);
  const [offline, setOffline] = createSignal(typeof navigator !== "undefined" ? !navigator.onLine : false);
  const [voiceDraft, setVoiceDraft] = createSignal(false);
  const [memoryItems, setMemoryItems] = createSignal<BaikoMemoryItem[]>([]);
  const [maskingLevel, setMaskingLevel] = createSignal("contacts");
  const [baikoOn, setBaikoOn] = createSignal(true);
  let scrollEl: HTMLDivElement | undefined;
  let rootEl: HTMLDivElement | undefined;

  const voice = createBaikoVoice({
    busy: () => assistant().busy(),
    onTranscript: (text) => {
      setDraft((prev) => {
        const base = prev.trim();
        return base ? `${base} ${text}` : text;
      });
      setVoiceDraft(true);
    },
  });

  onMount(() => {
    const a = assistant();
    a.refreshAIConfig();
    void a.refreshSessions();
    void fetchCopilotConfig().then((cfg) => {
      if (!cfg) return;
      setMaskingLevel(cfg.masking_level || "contacts");
      setBaikoOn(cfg.enabled !== false);
    });
    void listBaikoMemory().then((res) => {
      if (res.success && res.data?.items) setMemoryItems(res.data.items);
    });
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
    setVoiceDraft(false);
  };

  const openHistory = () => {
    setHistoryOpen(true);
    void assistant().refreshSessions();
    void listBaikoMemory().then((res) => {
      if (res.success && res.data?.items) setMemoryItems(res.data.items);
    });
  };

  const baikoOff = () => !baikoOn();
  const contextChips = () => {
    const chips = [`On screen: Workspace`];
    const m = maskingLevel();
    if (m && m !== "off") chips.push(`Masked: ${m === "names" ? "all names" : "customer contacts"}`);
    return chips;
  };

  return (
    <div
      ref={rootEl}
      class="baiko-root flex flex-col bg-body md:flex-row"
      style={{
        height: "calc(100dvh - 3.5rem)",
        "min-height": "calc(100vh - 3.5rem)",
        "padding-bottom": "var(--baiko-keyboard-inset, 0px)",
      }}
    >
      <aside class="hidden w-64 shrink-0 flex-col border-r border-stroke bg-surface md:flex">
        <div class="flex items-center justify-between gap-2 border-b border-stroke px-3 py-3">
          <div>
            <p class="m-0 text-sm font-semibold text-text-primary">Baiko</p>
            <p class="m-0 text-sm text-text-secondary">Workspace</p>
          </div>
          <Button type="button" variant="ghost" size="sm" class="min-h-11" onClick={() => assistant().newChat()}>
            New chat
          </Button>
        </div>
        <HistoryList
          sessions={assistant().sessions()}
          activeId={assistant().sessionId()}
          onSelect={(id) => void assistant().loadSession(id)}
          onDelete={(id) => void assistant().removeSession(id)}
          memoryItems={memoryItems()}
          retentionNote="Chats follow your company retention setting."
          search={false}
        />
      </aside>

      <div class="flex min-w-0 flex-1 flex-col bg-surface">
        <BaikoPrivacyGate onDataDeleted={() => assistant().newChat()}>
          <header class="flex shrink-0 items-center justify-between gap-2 border-b border-stroke px-3 py-2">
            <div class="flex min-w-0 items-center gap-2 md:hidden">
              <Button type="button" variant="ghost" size="sm" class="min-h-11" aria-label="History" onClick={openHistory}>
                <Icon name="act-menu" size={20} />
              </Button>
              <p class="m-0 truncate text-sm font-semibold text-text-primary">Baiko</p>
            </div>
            <div class="hidden min-w-0 flex-1 items-center justify-between gap-2 md:flex">
              <p class="m-0 truncate text-sm font-semibold text-text-primary">
                {assistant().messages().find((m) => m.role === "user")?.role === "user"
                  ? (assistant().messages().find((m) => m.role === "user") as { text: string }).text.slice(0, 48) || "Baiko"
                  : "Baiko"}
              </p>
              <BaikoStatusPill masking={maskingLevel()} />
            </div>
            <div class="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="min-h-11 md:hidden"
                aria-label="New chat"
                onClick={() => assistant().newChat()}
              >
                New
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="min-h-11"
                aria-label="Remembered notes"
                onClick={() => setSettingsOpen(true)}
              >
                <Icon name="mod-settings" size={20} />
              </Button>
            </div>
          </header>

          <Show when={offline()}>
            <BaikoBanner tone="bad">You are offline. Your question will send when you reconnect. Approvals stay blocked offline.</BaikoBanner>
          </Show>
          <Show when={baikoOff()}>
            <BaikoBanner tone="warn">Baiko is turned off for this company. Ask your admin to turn it on.</BaikoBanner>
          </Show>
          <div class="sr-only" aria-live="polite">
            {voice.statusLine() || voice.voiceError()}
          </div>

          <div ref={scrollEl} class="flex-1 overflow-y-auto px-4 py-4 md:px-8">
            <Show
              when={assistant().messages().length > 0}
              fallback={
                <div class="space-y-6">
                  <BriefingHome onAsk={(q) => assistant().ask(q)} chips={phoneStarterChips()} />
                  <div class="hidden space-y-6 md:block">
                    <For each={[...COPILOT_WORKFLOW_GROUPS]}>
                      {(group) => (
                        <section class="space-y-2">
                          <h3 class="text-sm font-semibold uppercase tracking-wide text-text-secondary">{group}</h3>
                          <div class="grid gap-2 sm:grid-cols-2">
                            <For each={COPILOT_WORKFLOW_TILES.filter((t) => t.group === group)}>
                              {(tile) => (
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  class="h-auto min-h-11 flex-col items-start whitespace-normal px-3 py-3 text-left"
                                  onClick={() => assistant().ask(tile.query)}
                                >
                                  <span class="block text-sm font-medium text-text-primary">{tile.label}</span>
                                  <span class="mt-0.5 block text-sm font-normal text-text-secondary">{tile.hint}</span>
                                </Button>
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

          <Show when={!baikoOff()}>
            <Show when={assistant().pendingDraft()}>
              {(p) => (
                <div class="mx-auto mb-2 max-w-3xl px-4 md:px-8">
                  <PendingDraftStrip
                    typeLabel={p().typeLabel}
                    onContinue={() => undefined}
                    onCancel={() => assistant().cancelPendingDraft()}
                  />
                </div>
              )}
            </Show>
            <Composer
              value={draft()}
              onInput={setDraft}
              onSubmit={submit}
              busy={assistant().busy()}
              voiceEnabled={assistant().voiceEnabled()}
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
              contextChips={contextChips()}
              showCamera={false}
            />
          </Show>
          <p class="mx-auto max-w-3xl px-4 pb-3 text-sm text-text-secondary md:px-8">
            <A href="/app/documentation" class="underline hover:text-text-primary">
              Help & guides
            </A>
            {" · "}
            Guides and live tools only — Baiko will not invent numbers.
          </p>
        </BaikoPrivacyGate>
      </div>

      <HistorySheet
        open={historyOpen()}
        onClose={() => setHistoryOpen(false)}
        sessions={assistant().sessions()}
        activeId={assistant().sessionId()}
        onSelect={(id) => void assistant().loadSession(id)}
        memoryItems={memoryItems()}
        retentionNote="Chats follow your company retention setting."
      />
      <BaikoSettingsSheet open={settingsOpen()} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

/** Test helper: full page must not force shared sessionsOpen. */
export function shouldForceSharedSessionsOpen(): boolean {
  return false;
}
