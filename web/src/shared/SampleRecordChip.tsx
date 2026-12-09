import { Show } from "solid-js";
import { getSampleViewMode } from "./sampleView";

type Rowish = { sample_batch_id?: number | null };

/** Small chip for list rows and headers in sample view (P06). */
export function SampleRecordChip(props: { row?: Rowish | null; class?: string }) {
  const show = () => {
    if (getSampleViewMode() === "sample") return true;
    const id = props.row?.sample_batch_id;
    return id != null && id > 0;
  };

  return (
    <Show when={show()}>
      <span
        class={`inline-flex shrink-0 items-center rounded-full border border-amber-400 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900 ${props.class ?? ""}`}
      >
        Sample
      </span>
    </Show>
  );
}