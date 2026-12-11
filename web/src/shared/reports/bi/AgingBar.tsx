import { For } from "solid-js";
import { formatAmount } from "../../money";
import "../reports.css";

export type AgingBucket = { id: string; label: string; amount: number; tone: 0 | 1 | 2 | 3 | 4 };

const LABELS = ["Not yet due", "1–30", "31–60", "61–90", "Over 90"] as const;

export function AgingBar(props: { buckets: AgingBucket[]; onPick?: (id: string) => void }) {
  const total = () => props.buckets.reduce((sum, b) => sum + Math.max(0, b.amount), 0) || 1;
  return (
    <div>
      <div class="rpt-age" aria-hidden="true">
        <For each={props.buckets}>
          {(bucket) => (
            <span class={`rpt-age${bucket.tone}`} style={{ width: `${(Math.max(0, bucket.amount) / total()) * 100}%` }} />
          )}
        </For>
      </div>
      <div class="rpt-bar">
        <For each={props.buckets}>
          {(bucket, i) => (
            <button type="button" class="rpt-chip" onClick={() => props.onPick?.(bucket.id)}>
              {LABELS[i()] ?? bucket.label}: {formatAmount(bucket.amount)}
            </button>
          )}
        </For>
      </div>
    </div>
  );
}
