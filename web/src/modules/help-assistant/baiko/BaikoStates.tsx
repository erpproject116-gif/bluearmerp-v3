import { Show } from "solid-js";
import { Button } from "../../../ui/Button";

export function BaikoLoadingSkeleton() {
  return (
    <div class="baiko-card" aria-live="polite" aria-busy="true">
      <div class="baiko-card-h">
        <span class="baiko-mark">B</span>
        <span>Understanding your question…</span>
      </div>
      <div class="baiko-card-b">
        <div class="baiko-skel" style={{ width: "92%" }} />
        <div class="baiko-skel" style={{ width: "78%" }} />
        <div class="baiko-skel" style={{ width: "64%" }} />
      </div>
    </div>
  );
}

export function BaikoBanner(props: {
  tone: "warn" | "bad" | "info";
  children: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div class={`baiko-banner ${props.tone}`} role="status">
      <div class="min-w-0 flex-1">{props.children}</div>
      <Show when={props.actionLabel && props.onAction}>
        <Button type="button" variant="secondary" size="sm" class="min-h-11 shrink-0" onClick={() => props.onAction?.()}>
          {props.actionLabel}
        </Button>
      </Show>
    </div>
  );
}

export function BaikoStatusPill(props: { model?: string; region?: string; masking?: string }) {
  const model = () => props.model || "Qwen";
  const region = () => props.region || "Singapore";
  const masking = () => {
    const m = (props.masking || "contacts").toLowerCase();
    if (m === "off") return "unmasked";
    if (m === "names" || m === "all" || m === "all names") return "names masked";
    return "masked";
  };
  const title = () =>
    `Answers use ${model()} in ${region()}. Personal details: ${masking()}.`;
  return (
    <span class="baiko-status-pill" title={title()}>
      <span class="baiko-dot" aria-hidden="true" />
      {model()} · {region()} · {masking()}
    </span>
  );
}
