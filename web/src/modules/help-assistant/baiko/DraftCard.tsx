import { For, Show, createMemo, createSignal } from "solid-js";
import { Button } from "../../../ui/Button";
import { seedStorageKeyForDraftType } from "../../../shared/copilotApproveHandoff";

export type BaikoDraft = {
  type: string;
  summary: string;
  payload: Record<string, unknown>;
  draft_id?: string;
  reason?: string;
  evidence?: Array<Record<string, unknown>>;
  expires_at?: string;
  required_permission?: string;
  risk?: "low" | "medium" | "high";
  flags?: string[];
};

const KIND_LABELS: Record<string, string> = {
  create_crm_follow_up: "Follow-up draft",
  open_purchase_request: "Purchase request",
  open_quotation: "Quotation",
  open_sales_order: "Sales order",
  open_purchase_order: "Purchase order",
  create_quotation_from_rfq: "Quotation from RFQ",
  open_rfq: "RFQ",
  map_import_dataset: "Import mapping",
};

function kindLabel(type: string): string {
  return KIND_LABELS[type] || type.replace(/_/g, " ");
}

function shortDraftNo(id?: string): string {
  if (!id) return "DR-····";
  const clean = id.replace(/-/g, "").slice(0, 4).toUpperCase();
  return `DR-${clean}`;
}

function minutesLeft(iso?: string): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.round((t - Date.now()) / 60_000));
}

function payloadPairs(payload: Record<string, unknown>): Array<{ k: string; v: string }> {
  const prefer = ["customer", "customer_name", "item", "item_name", "qty", "quantity", "branch", "location", "due", "due_date", "amount", "est_cost", "cost", "total"];
  const out: Array<{ k: string; v: string }> = [];
  const seen = new Set<string>();
  for (const key of prefer) {
    if (payload[key] == null || payload[key] === "") continue;
    seen.add(key);
    out.push({ k: key.replace(/_/g, " "), v: String(payload[key]) });
    if (out.length >= 6) return out;
  }
  for (const [k, v] of Object.entries(payload)) {
    if (seen.has(k) || v == null || v === "" || typeof v === "object") continue;
    out.push({ k: k.replace(/_/g, " "), v: String(v) });
    if (out.length >= 6) break;
  }
  return out;
}

function effectNote(type: string): string {
  if (type.startsWith("open_") || type.includes("quotation") || type.includes("purchase") || type.includes("sales")) {
    return "Approve opens the form filled in. You save it there.";
  }
  if (type.includes("follow_up") || type.includes("crm")) {
    return "Approve creates one CRM follow-up task. No email is sent.";
  }
  return "Approve applies this draft. Nothing is saved until you Approve.";
}

export function DraftCard(props: {
  draft: BaikoDraft;
  acting?: boolean;
  note?: string;
  receiptHref?: string;
  batch?: BaikoDraft[];
  onApprove: () => void;
  onDeny: () => void;
  onEditInModule?: () => void;
  onApproveBatch?: (draft: BaikoDraft) => void;
  compact?: boolean;
}) {
  const [showEvidence, setShowEvidence] = createSignal(false);
  const evidence = () => props.draft.evidence ?? [];
  const mins = createMemo(() => minutesLeft(props.draft.expires_at));
  const expired = createMemo(() => {
    if (props.note?.toLowerCase().includes("expir")) return true;
    const m = mins();
    return m !== null && m <= 0 && !!props.draft.expires_at;
  });
  const canEdit = createMemo(
    () => !!props.onEditInModule || !!seedStorageKeyForDraftType(props.draft.type) || props.draft.type.startsWith("open_"),
  );
  const pairs = createMemo(() => payloadPairs(props.draft.payload ?? {}));
  const kind = () => kindLabel(props.draft.type);
  const a11yName = () => `Draft ${kind()} — ${props.draft.summary}`;

  return (
    <Show
      when={!props.note || (!props.note.toLowerCase().includes("approved") && !props.note.toLowerCase().includes("denied"))}
      fallback={
        <div class="baiko-receipt" role="status" tabindex={-1}>
          <span>{props.note}</span>
          <Show when={props.receiptHref}>
            <a class="text-brand-700 underline" href={props.receiptHref}>
              Open
            </a>
          </Show>
        </div>
      }
    >
      <div
        class={`baiko-slip${expired() ? " baiko-expired" : ""}`}
        role="group"
        aria-label={a11yName()}
      >
        <div class="baiko-sh">
          <span class="baiko-kind">{kind()}</span>
          <span class="baiko-draftno">{shortDraftNo(props.draft.draft_id)}</span>
          <Show when={mins() !== null}>
            <span class="baiko-exp">
              {expired() ? "Expired" : mins()! < 10 ? `Expires in ${mins()} min` : `${mins()} min left`}
            </span>
          </Show>
        </div>
        <div class="baiko-sb">
          <p class="m-0 text-sm font-medium text-text-primary">{props.draft.summary}</p>
          <Show when={pairs().length > 0}>
            <dl class="baiko-kv">
              <For each={pairs()}>
                {(row) => (
                  <>
                    <dt>{row.k}</dt>
                    <dd class="baiko-num">{row.v}</dd>
                  </>
                )}
              </For>
            </dl>
          </Show>
          <Show when={props.draft.reason}>
            <div class="baiko-why">
              <div class="baiko-why-h">Why</div>
              <div>{props.draft.reason}</div>
            </div>
          </Show>
          <Show when={(props.draft.flags?.length ?? 0) > 0}>
            <ul class="m-0 list-none space-y-0.5 p-0 text-sm text-text-secondary">
              <For each={props.draft.flags}>{(f) => <li>{f}</li>}</For>
            </ul>
          </Show>
          <Show when={props.draft.risk === "high"}>
            <p class="baiko-note m-0">Check every amount — nothing is posted until you save.</p>
          </Show>
          <p class="baiko-note m-0">{effectNote(props.draft.type)}</p>
          <Show when={expired()}>
            <p class="baiko-note m-0">This draft expired. Prepare again with fresh data.</p>
          </Show>
          <Show when={evidence().length > 0}>
            <Button type="button" variant="ghost" size="sm" class="px-0" onClick={() => setShowEvidence(!showEvidence())}>
              {showEvidence() ? "Hide evidence" : "Show evidence"}
            </Button>
            <Show when={showEvidence()}>
              <ul class="m-0 list-none space-y-0.5 p-0 text-sm text-text-secondary">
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
          <Show when={props.draft.required_permission}>
            <p class="baiko-note m-0">
              Needs: {props.draft.required_permission}
            </p>
          </Show>
        </div>
        <Show when={!expired()}>
          <div class={`baiko-acts${props.compact ? " baiko-phone" : ""}`}>
            <Show when={props.compact}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="min-h-12"
                disabled={props.acting}
                onClick={() => props.onDeny()}
              >
                Deny
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                class="min-h-12"
                disabled={props.acting}
                onClick={() => props.onApprove()}
                aria-label={`Approve ${kind()}`}
              >
                Approve {kind()}
              </Button>
            </Show>
            <Show when={!props.compact}>
              <Button
                type="button"
                variant="primary"
                size="sm"
                class="min-h-11"
                disabled={props.acting}
                onClick={() => props.onApprove()}
                aria-label={`Approve ${kind()}`}
              >
                Approve
              </Button>
              <Show when={canEdit()}>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  class="min-h-11"
                  disabled={props.acting}
                  onClick={() => (props.onEditInModule ? props.onEditInModule() : props.onApprove())}
                >
                  Edit in module
                </Button>
              </Show>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="min-h-11"
                disabled={props.acting}
                onClick={() => props.onDeny()}
              >
                Deny
              </Button>
            </Show>
          </div>
        </Show>
      </div>
      <Show when={(props.batch?.length ?? 0) > 0}>
        <ul class="baiko-mini">
          <For each={props.batch}>
            {(d) => (
              <li>
                <span class="min-w-0 flex-1 truncate">{d.summary}</span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={props.acting}
                  onClick={() => props.onApproveBatch?.(d)}
                >
                  Approve
                </Button>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </Show>
  );
}
