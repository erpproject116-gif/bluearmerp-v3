import { createSignal, For, Show } from "solid-js";
import { Button } from "../../../ui/Button";
import { postBaikoFeedback } from "../helpApi";

const DOWN_REASONS = [
  { id: "wrong_numbers", label: "Wrong numbers" },
  { id: "wrong_record", label: "Wrong record" },
  { id: "didnt_understand", label: "Didn't understand" },
  { id: "missing_info", label: "Missing info" },
  { id: "too_slow", label: "Too slow" },
  { id: "other", label: "Other" },
];

export function FeedbackBar(props: {
  runId?: number;
  draftId?: string;
  rememberHints?: string[];
  onRemember?: (text: string) => void;
}) {
  const [vote, setVote] = createSignal<"up" | "down" | "">("");
  const [reason, setReason] = createSignal("");
  const [note, setNote] = createSignal("");
  const [saving, setSaving] = createSignal(false);

  const submit = async (v: "up" | "down", reasonCode?: string) => {
    if (!props.runId && !props.draftId) return;
    setSaving(true);
    try {
      await postBaikoFeedback({
        run_id: props.runId,
        draft_id: props.draftId,
        vote: v,
        reason_code: reasonCode || undefined,
      });
      setVote(v);
      if (v === "down" && reasonCode) setReason(reasonCode);
      setNote(v === "up" ? "Thanks — noted." : "Thanks — we'll review this.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div class="space-y-2 border-t border-stroke pt-2">
      <Show when={!vote()}>
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-sm text-text-secondary">Was this helpful?</span>
          <Button type="button" variant="secondary" size="sm" disabled={saving()} onClick={() => void submit("up")}>
            Yes
          </Button>
          <Button type="button" variant="secondary" size="sm" disabled={saving()} onClick={() => setVote("down")}>
            No
          </Button>
        </div>
      </Show>
      <Show when={vote() === "down" && !reason()}>
        <div class="flex flex-wrap gap-2">
          <For each={DOWN_REASONS}>
            {(r) => (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={saving()}
                onClick={() => void submit("down", r.id)}
              >
                {r.label}
              </Button>
            )}
          </For>
        </div>
      </Show>
      <Show when={note()}>
        <p class="m-0 text-sm text-text-secondary">{note()}</p>
      </Show>
      <Show when={(props.rememberHints?.length ?? 0) > 0 && props.onRemember}>
        <div class="space-y-1">
          <p class="m-0 text-sm font-medium text-text-primary">Remember this?</p>
          <For each={props.rememberHints}>
            {(hint) => (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="min-h-11"
                onClick={() => props.onRemember?.(hint)}
              >
                {hint}
              </Button>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
