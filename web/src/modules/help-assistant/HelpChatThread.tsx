import { createSignal, For, Show } from "solid-js";
import { Button } from "../../ui/Button";
import { denyCopilotAction } from "./helpApi";
import { HelpDeepLinkChips, HelpMarkdown } from "./HelpMarkdown";
import { HelpResultCard } from "./HelpResultCard";
import type { HelpChatMessage } from "./helpTypes";
import { approveAndOpenCopilotDraft } from "../../shared/copilotApproveHandoff";
import { ClarifyChips } from "./baiko/ClarifyChips";
import { DraftCard } from "./baiko/DraftCard";
import { FeedbackBar } from "./baiko/FeedbackBar";
import { SourcesList } from "./baiko/SourcesList";
import { StepList, type BaikoStep } from "./baiko/StepList";
import { confirmBaikoMemory } from "./helpApi";

function AssistantBubble(props: {
  message: Extract<HelpChatMessage, { role: "assistant" }>;
  pathname: string;
  onAsk?: (text: string) => void;
}) {
  const [acting, setActing] = createSignal(false);
  const [actionNote, setActionNote] = createSignal("");
  const [detailsOpen, setDetailsOpen] = createSignal(false);
  const reply = () => props.message.reply;

  const deepLinks = () => reply().deepLinks ?? [];
  const primaryLink = () => (deepLinks().length === 1 ? deepLinks()[0] : null);
  const extraLinks = () => (deepLinks().length > 1 ? deepLinks() : []);
  const hasDetails = () =>
    !!reply().usedAi ||
    extraLinks().length > 0 ||
    (reply().hits?.length ?? 0) > 0 ||
    (reply().sources?.length ?? 0) > 0;

  const onApprove = async () => {
    const draft = reply().actionDraft;
    if (!draft || acting()) return;
    setActing(true);
    try {
      const outcome = await approveAndOpenCopilotDraft(draft, reply().sessionId);
      if (!outcome.ok) {
        setActionNote(outcome.message);
        return;
      }
      if (outcome.assigned) {
        setActionNote(outcome.hint || "Opening…");
        return;
      }
      setActionNote(outcome.hint || "Approved.");
    } finally {
      setActing(false);
    }
  };

  const onDeny = async () => {
    const draft = reply().actionDraft;
    if (!draft || acting()) return;
    setActing(true);
    try {
      await denyCopilotAction(draft, reply().sessionId);
      setActionNote("Denied — nothing was posted.");
    } finally {
      setActing(false);
    }
  };

  return (
    <div class="flex justify-start">
      <div class="w-full max-w-2xl space-y-2.5 rounded-2xl rounded-bl-md border border-stroke bg-surface px-4 py-3 shadow-sm">
        <Show when={reply().steps?.length}>
          <StepList steps={(reply().steps ?? []) as BaikoStep[]} />
        </Show>
        <Show when={reply().clarify}>
          {(c) => (
            <ClarifyChips
              clarify={c()}
              onPick={(choice) => props.onAsk?.(choice)}
            />
          )}
        </Show>
        <Show when={!reply().clarify}>
          <HelpMarkdown content={reply().message} hideExternalNote />
        </Show>
        <Show when={reply().sources?.length}>
          <SourcesList sources={reply().sources ?? []} />
        </Show>
        <Show when={primaryLink()}>
          {(link) => <HelpDeepLinkChips links={[link()]} />}
        </Show>
        <Show when={reply().actionDraft}>
          {(draft) => (
            <DraftCard
              draft={draft()!}
              acting={acting()}
              note={actionNote()}
              onApprove={() => void onApprove()}
              onDeny={() => void onDeny()}
            />
          )}
        </Show>
        <FeedbackBar
          runId={reply().runId}
          draftId={reply().actionDraft?.draft_id}
          rememberHints={reply().rememberHints}
          onRemember={(text) => void confirmBaikoMemory(text, "user")}
        />
        <Show when={reply().fallback && reply().suggestions?.length}>
          <div class="flex flex-wrap gap-2">
            <For each={reply().suggestions}>
              {(title) => (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => props.onAsk?.(title)}
                >
                  {title}
                </Button>
              )}
            </For>
          </div>
        </Show>
        <Show when={hasDetails()}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            class="px-0"
            onClick={() => setDetailsOpen(!detailsOpen())}
          >
            {detailsOpen() ? "Hide details" : "Details"}
            <Show when={!detailsOpen() && (reply().hits?.length ?? 0) > 0}>
              <span class="ml-1 text-text-secondary">
                · {reply().hits!.length} guide{reply().hits!.length === 1 ? "" : "s"}
              </span>
            </Show>
          </Button>
        </Show>
        <Show when={detailsOpen()}>
          <div class="space-y-2 border-t border-stroke/60 pt-2">
            <Show when={reply().usedAi}>
              <p class="text-xs text-text-secondary">
                {reply().mode === "ops"
                  ? "Live data summary (permission-scoped)."
                  : "AI summary grounded in Bluearm guides and any files you attached."}
              </p>
            </Show>
            <Show when={extraLinks().length > 0}>
              <HelpDeepLinkChips links={extraLinks()} />
            </Show>
            <For each={reply().hits}>
              {(hit) => <HelpResultCard hit={hit} query={reply().query} pathname={props.pathname} />}
            </For>
            <p class="text-xs text-text-secondary">Links marked “opens outside Bluearm” leave this app.</p>
          </div>
        </Show>
      </div>
    </div>
  );
}

export function HelpChatThread(props: {
  messages: HelpChatMessage[];
  pathname: string;
  onAsk?: (text: string) => void;
  streamingText?: string;
  busy?: boolean;
  liveSteps?: BaikoStep[];
}) {
  return (
    <div class="flex flex-col gap-4">
      <For each={props.messages}>
        {(msg) =>
          msg.role === "user" ? (
            <div class="flex justify-end">
              <div class="w-full max-w-xl space-y-2 rounded-2xl rounded-br-md bg-brand-600 px-3 py-2 text-sm text-white">
                <p class="whitespace-pre-wrap m-0">{msg.text}</p>
                <Show when={msg.attachments?.length}>
                  <div class="flex flex-wrap gap-1.5">
                    <For each={msg.attachments}>
                      {(a) => (
                        <span class="rounded bg-brand-700 px-2 py-0.5 text-xs">{a.name}</span>
                      )}
                    </For>
                  </div>
                </Show>
              </div>
            </div>
          ) : (
            <AssistantBubble message={msg} pathname={props.pathname} onAsk={props.onAsk} />
          )
        }
      </For>
      <Show when={props.busy && (props.liveSteps?.length ?? 0) > 0}>
        <div class="flex justify-start">
          <div class="w-full max-w-2xl space-y-2">
            <StepList steps={props.liveSteps ?? []} />
            <Show when={props.streamingText}>
              <div class="rounded-2xl rounded-bl-md border border-dashed border-stroke bg-panel px-4 py-3">
                <HelpMarkdown content={props.streamingText || ""} class="text-text-secondary" hideExternalNote />
              </div>
            </Show>
          </div>
        </div>
      </Show>
      <Show when={props.streamingText && !(props.busy && (props.liveSteps?.length ?? 0) > 0)}>
        <div class="flex justify-start">
          <div class="w-full max-w-2xl rounded-2xl rounded-bl-md border border-dashed border-stroke bg-panel px-4 py-3">
            <HelpMarkdown content={props.streamingText || ""} class="text-text-secondary" hideExternalNote />
          </div>
        </div>
      </Show>
      <Show when={props.busy && !props.streamingText && !(props.liveSteps?.length)}>
        <div class="flex justify-start" aria-live="polite" aria-busy="true">
          <div class="inline-flex w-full max-w-2xl items-center gap-2.5 rounded-2xl rounded-bl-md border border-stroke bg-surface px-4 py-3 text-sm text-text-secondary shadow-sm">
            <span
              class="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-brand-600 border-t-transparent"
              aria-hidden="true"
            />
            <span>Baiko is thinking…</span>
          </div>
        </div>
      </Show>
    </div>
  );
}
