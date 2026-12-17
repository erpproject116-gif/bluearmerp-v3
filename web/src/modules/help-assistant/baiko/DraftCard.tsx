import { For, Show, createSignal } from "solid-js";
import { Button } from "../../../ui/Button";

export type BaikoDraft = {
  type: string;
  summary: string;
  payload: Record<string, unknown>;
  draft_id?: string;
  reason?: string;
  evidence?: Array<Record<string, unknown>>;
  risk?: "low" | "medium" | "high";
  flags?: string[];
};

export function DraftCard(props: {
  draft: BaikoDraft;
  acting?: boolean;
  note?: string;
  onApprove: () => void;
  onDeny: () => void;
}) {
  const [showEvidence, setShowEvidence] = createSignal(false);
  const evidence = () => props.draft.evidence ?? [];
  const flags = () => props.draft.flags ?? [];
  const highRisk = () => props.draft.risk === "high";

  return (
    <div class="rounded-xl border border-warning-border bg-warning-bg px-3 py-2.5 text-sm text-text-primary">
      <p class="m-0 font-medium">Action draft — Approve to continue (nothing posted yet)</p>
      <p class="mt-1 m-0">{props.draft.summary}</p>
      <Show when={props.draft.reason}>
        <p class="mt-1 m-0 text-text-secondary">Why: {props.draft.reason}</p>
      </Show>
      <Show when={flags().length > 0}>
        <ul class="mt-1 list-none space-y-0.5 p-0 text-text-secondary">
          <For each={flags()}>{(f) => <li>{f}</li>}</For>
        </ul>
      </Show>
      <Show when={highRisk()}>
        <p class="mt-1 m-0 text-sm text-text-secondary">
          Check every amount — nothing is posted until you save.
        </p>
      </Show>
      <Show when={evidence().length > 0}>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          class="mt-1 px-0"
          onClick={() => setShowEvidence(!showEvidence())}
        >
          {showEvidence() ? "Hide evidence" : "Show evidence"}
        </Button>
        <Show when={showEvidence()}>
          <ul class="mt-1 list-none space-y-0.5 p-0 text-text-secondary">
            <For each={evidence()}>
              {(row) => (
                <li>
                  {String(row.label || row.tool || "source")}
                  <Show when={row.detail}>
                    <span> · {String(row.detail)}</span>
                  </Show>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </Show>
      <Show when={!props.note}>
        <div class="mt-2 flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="primary"
            size="sm"
            class="min-h-11 w-full sm:w-auto"
            disabled={props.acting}
            onClick={() => props.onApprove()}
          >
            Approve
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            class="min-h-11 w-full sm:w-auto"
            disabled={props.acting}
            onClick={() => props.onDeny()}
          >
            Deny
          </Button>
        </div>
      </Show>
      <Show when={props.note}>
        <p class="mt-2 m-0 text-text-secondary">{props.note}</p>
      </Show>
    </div>
  );
}
