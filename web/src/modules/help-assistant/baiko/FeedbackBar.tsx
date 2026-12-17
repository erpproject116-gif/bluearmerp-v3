import { createSignal, For, Show } from "solid-js";
import { Button } from "../../../ui/Button";
import { Icon } from "../../../ui/Icon";
import { postBaikoFeedback } from "../helpApi";

const DOWN_REASONS = [
  { id: "wrong_numbers", label: "Wrong numbers" },
  { id: "wrong_record", label: "Wrong record/customer" },
  { id: "didnt_understand", label: "Didn't understand" },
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
  const [correction, setCorrection] = createSignal("");
  const [note, setNote] = createSignal("");
  const [saving, setSaving] = createSignal(false);
  const [remembered, setRemembered] = createSignal<string[]>([]);

  const submit = async (v: "up" | "down", reasonCode?: string) => {
    if (!props.runId && !props.draftId) return;
    setSaving(true);
    try {
      await postBaikoFeedback({
        run_id: props.runId,
        draft_id: props.draftId,
        vote: v,
        reason_code: reasonCode || undefined,
        correction: v === "down" ? correction().trim() || undefined : undefined,
      });
      setVote(v);
      if (v === "down" && reasonCode) setReason(reasonCode);
      setNote(
        v === "up"
          ? "Thanks — noted."
          : "Your admin reviews this. Baiko doesn't change rules by itself.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div class="space-y-2 border-t border-stroke pt-2">
      <Show when={!vote()}>
        <div class="baiko-fb">
          <span>Was this helpful?</span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            class="min-h-11 min-w-11"
            disabled={saving()}
            aria-label="Yes, helpful"
            onClick={() => void submit("up")}
          >
            <Icon name="ui-success" size={16} />
            <span class="sr-only">Yes</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            class="min-h-11 min-w-11"
            disabled={saving()}
            aria-label="No, not helpful"
            onClick={() => setVote("down")}
          >
            <Icon name="ui-error" size={16} />
            <span class="sr-only">No</span>
          </Button>
        </div>
      </Show>
      <Show when={vote() === "down" && !reason()}>
        <div class="space-y-2">
          <div class="flex flex-wrap gap-2">
            <For each={DOWN_REASONS}>
              {(r) => (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  class="min-h-11"
                  disabled={saving()}
                  onClick={() => void submit("down", r.id)}
                >
                  {r.label}
                </Button>
              )}
            </For>
          </div>
          <label class="block text-sm text-text-secondary">
            Optional correction
            <textarea
              class="mt-1 w-full min-h-11 rounded-lg border border-stroke bg-surface px-3 py-2 text-sm text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600"
              rows={2}
              value={correction()}
              onInput={(e) => setCorrection(e.currentTarget.value)}
              placeholder="What should Baiko have said?"
            />
          </label>
        </div>
      </Show>
      <Show when={note()}>
        <p class="m-0 text-sm text-text-secondary">{note()}</p>
      </Show>
      <Show when={(props.rememberHints?.length ?? 0) > 0 && props.onRemember}>
        <For each={props.rememberHints!.filter((h) => !remembered().includes(h))}>
          {(hint) => (
            <div class="baiko-memory">
              <p class="m-0 text-sm text-text-primary">Remember that {hint.replace(/^Remember\s+/i, "")}</p>
              <div class="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  class="min-h-11"
                  onClick={() => setRemembered((prev) => [...prev, hint])}
                >
                  No
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  class="min-h-11"
                  onClick={() => {
                    props.onRemember?.(hint);
                    setRemembered((prev) => [...prev, hint]);
                  }}
                >
                  Remember
                </Button>
              </div>
            </div>
          )}
        </For>
      </Show>
    </div>
  );
}
