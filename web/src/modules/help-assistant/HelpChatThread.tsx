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
import { BaikoLoadingSkeleton } from "./baiko/BaikoStates";
import { confirmBaikoMemory } from "./helpApi";

function useCompact() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 767px)").matches;
}

function AssistantBubble(props: {
  message: Extract<HelpChatMessage, { role: "assistant" }>;
  pathname: string;
  onAsk?: (text: string) => void;
  compact?: boolean;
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
      const when = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      if (outcome.assigned) {
        setActionNote(outcome.hint || `Approved ${when} · Opening…`);
        return;
      }
      setActionNote(outcome.hint || `Approved ${when}`);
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
      setActionNote("Denied — nothing was saved.");
    } finally {
      setActing(false);
    }
  };

  return (
    <div class="flex justify-start">
      <div class="baiko-card">
        <div class="baiko-card-h">
          <span class="baiko-mark">B</span>
          <span>Baiko</span>
        </div>
        <div class="baiko-card-b">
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
            <div class="ans text-sm">
              <HelpMarkdown content={reply().message} hideExternalNote />
            </div>
          </Show>
          <Show when={primaryLink()}>
            {(link) => <HelpDeepLinkChips links={[link()]} />}
          </Show>
          <Show when={reply().actionDraft}>
            {(draft) => (
              <DraftCard
                draft={{
                  ...draft()!,
                  expires_at: draft()!.expires_at,
                  required_permission: draft()!.required_permission,
                }}
                acting={acting()}
                note={actionNote()}
                compact={props.compact ?? useCompact()}
                onApprove={() => void onApprove()}
                onDeny={() => void onDeny()}
                onEditInModule={() => void onApprove()}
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
                  <Button type="button" variant="secondary" size="sm" class="min-h-11" onClick={() => props.onAsk?.(title)}>
                    {title}
                  </Button>
                )}
              </For>
            </div>
          </Show>
          <Show when={hasDetails()}>
            <Button type="button" variant="ghost" size="sm" class="px-0 min-h-11" onClick={() => setDetailsOpen(!detailsOpen())}>
              {detailsOpen() ? "Hide details" : "Details"}
              <Show when={!detailsOpen() && (reply().hits?.length ?? 0) > 0}>
                <span class="ml-1 text-text-secondary">
                  · {reply().hits!.length} guide{reply().hits!.length === 1 ? "" : "s"}
                </span>
              </Show>
            </Button>
          </Show>
          <Show when={detailsOpen()}>
            <div class="space-y-2 border-t border-stroke pt-2">
              <Show when={reply().usedAi}>
                <p class="text-sm text-text-secondary m-0">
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
            </div>
          </Show>
        </div>
        <Show when={reply().sources?.length}>
          <SourcesList sources={reply().sources ?? []} />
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
  elapsedLabel?: string;
}) {
  const compact = useCompact();

  return (
    <div class="flex flex-col gap-4">
      <For each={props.messages}>
        {(msg) =>
          msg.role === "user" ? (
            <div class="flex justify-end">
              <div class="baiko-user-bubble">
                <p class="whitespace-pre-wrap m-0">{msg.text}</p>
                <Show when={msg.attachments?.length}>
                  <div class="flex flex-wrap gap-1.5">
                    <For each={msg.attachments}>
                      {(a) => (
                        <span class="baiko-attach-chip">
                          {a.name}
                          <span>· read ✓</span>
                        </span>
                      )}
                    </For>
                  </div>
                </Show>
              </div>
            </div>
          ) : (
            <AssistantBubble message={msg} pathname={props.pathname} onAsk={props.onAsk} compact={compact} />
          )
        }
      </For>
      <Show when={props.busy && (props.liveSteps?.length ?? 0) > 0}>
        <div class="flex justify-start">
          <div class="baiko-card">
            <div class="baiko-card-h">
              <span class="baiko-mark">B</span>
              <span>Working on it</span>
            </div>
            <div class="baiko-card-b">
              <StepList steps={props.liveSteps ?? []} elapsedLabel={props.elapsedLabel} />
              <Show when={props.streamingText}>
                <div class="ans text-sm text-text-secondary">
                  <HelpMarkdown content={props.streamingText || ""} hideExternalNote />
                  <span class="baiko-caret" aria-hidden="true" />
                </div>
              </Show>
            </div>
          </div>
        </div>
      </Show>
      <Show when={props.streamingText && !(props.busy && (props.liveSteps?.length ?? 0) > 0)}>
        <div class="flex justify-start">
          <div class="baiko-card">
            <div class="baiko-card-b">
              <div class="ans text-sm text-text-secondary">
                <HelpMarkdown content={props.streamingText || ""} hideExternalNote />
                <span class="baiko-caret" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </Show>
      <Show when={props.busy && !props.streamingText && !(props.liveSteps?.length)}>
        <div class="flex justify-start">
          <BaikoLoadingSkeleton />
        </div>
      </Show>
    </div>
  );
}
