import { Button } from "../../../ui/Button";

export function PendingDraftStrip(props: {
  typeLabel: string;
  onContinue: () => void;
  onCancel: () => void;
}) {
  return (
    <div class="flex flex-col gap-2 rounded-xl border border-stroke bg-surface px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
      <p class="m-0 text-sm text-text-primary">
        Your {props.typeLabel} draft is still waiting.
      </p>
      <div class="flex gap-2">
        <Button type="button" variant="primary" size="sm" class="min-h-11" onClick={() => props.onContinue()}>
          Continue
        </Button>
        <Button type="button" variant="secondary" size="sm" class="min-h-11" onClick={() => props.onCancel()}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
