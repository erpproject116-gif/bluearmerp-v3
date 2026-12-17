import { createSignal, For, Show } from "solid-js";
import type { MeData } from "./auth-context";
import { isTenantModuleEnabled } from "./moduleAccess";
import { useInlineGuides } from "./inlineGuides";

export type LoadSlipOption = {
  id: string;
  label: string;
  group: string;
  disabled?: boolean;
  hint?: string;
};

type PartnerKind = "customer" | "vendor";

type Props = {
  label?: string;
  options: LoadSlipOption[];
  onSelect: (id: string) => void;
  disabled?: boolean;
  /** Optional guided hint when the form prefers a partner first (filter only — not a hard lock). */
  partnerLabel?: PartnerKind;
};

function partnerHintText(kind: PartnerKind): string {
  const noun = kind === "vendor" ? "Vendor" : "Customer";
  return `Tip: pick a ${noun} to pre-filter open lines, or leave blank and browse all partners inside the Load Slip monitor (Selling and Buying sources).`;
}

export function LoadSlipMenu(props: Props) {
  const guides = useInlineGuides();
  const [open, setOpen] = createSignal(false);
  const [nudge, setNudge] = createSignal(false);

  const groups = () => {
    const map = new Map<string, LoadSlipOption[]>();
    for (const opt of props.options) {
      const list = map.get(opt.group) ?? [];
      list.push(opt);
      map.set(opt.group, list);
    }
    return [...map.entries()];
  };

  const empty = () => props.options.length === 0;
  const needsPartner = () => Boolean(props.disabled && props.partnerLabel);
  const hardDisabled = () => empty() && !props.partnerLabel;
  const locked = () => Boolean(props.disabled) || empty();
  const showGuide = () => guides.enabled() && (needsPartner() || (nudge() && locked()));

  const guideText = () => {
    if (props.disabled && props.partnerLabel) return partnerHintText(props.partnerLabel);
    if (empty()) {
      return "No Load Slip sources configured for this screen.";
    }
    if (props.disabled) return "Load Slip is not available on this document right now.";
    return "";
  };

  const onButtonClick = () => {
    if (props.disabled || empty()) {
      setNudge(true);
      setOpen(false);
      return;
    }
    setNudge(false);
    setOpen((v) => !v);
  };

  return (
    <div class="flex flex-wrap items-center gap-2">
      <div class="relative inline-block">
        <button
          type="button"
          class="rounded border border-stroke px-3 py-1.5 text-sm text-brand-600 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
          classList={{
            "cursor-not-allowed opacity-50 ring-2 ring-amber-400 ring-offset-1": locked() && !hardDisabled(),
            "ring-2 ring-amber-400 ring-offset-1": needsPartner(),
          }}
          disabled={hardDisabled()}
          aria-disabled={locked() ? true : undefined}
          aria-describedby={showGuide() ? "load-slip-guide" : undefined}
          title={guideText() || undefined}
          onClick={onButtonClick}
        >
          {props.label ?? "Load Slip"}
        </button>
        <Show when={open() && !locked()}>
          <div class="fixed inset-0 z-[55]" onClick={() => setOpen(false)} />
          <div class="absolute left-0 top-full z-[56] mt-1 max-h-[60dvh] w-80 max-w-[calc(100vw-2rem)] overflow-auto rounded-lg border border-stroke bg-white py-1 shadow-lg">
            <For each={groups()}>
              {([group, opts]) => (
                <div class="border-b border-stroke/60 last:border-0">
                  <p class="px-3 py-1.5 text-xs font-semibold uppercase text-text-secondary">{group}</p>
                  <For each={opts}>
                    {(opt) => (
                      <button
                        type="button"
                        class="flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40"
                        disabled={opt.disabled}
                        title={opt.hint}
                        onClick={() => {
                          if (opt.disabled) return;
                          setOpen(false);
                          props.onSelect(opt.id);
                        }}
                      >
                        <span>{opt.label}</span>
                        <Show when={opt.hint}>
                          <span class="text-xs text-text-secondary">{opt.hint}</span>
                        </Show>
                      </button>
                    )}
                  </For>
                </div>
              )}
            </For>
          </div>
        </Show>
      </div>

      <Show when={showGuide() && guideText()}>
        <p
          id="load-slip-guide"
          class="max-w-md rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-950"
          role="status"
        >
          <span class="font-semibold">Tip: </span>
          {guideText()}
        </p>
      </Show>
    </div>
  );
}

const MAP_HINT = "Map item/qty (does not consume the other side’s residual ledger)";

/** Shared Selling sources — usable from buying docs as map/copy. */
export const SELLING_LOAD_SLIP_SOURCES: LoadSlipOption[] = [
  { id: "so", label: "Sales Order", group: "Selling", hint: "One sales order and its remaining lines" },
  { id: "quotation", label: "Quotation", group: "Selling", hint: "One quotation and its remaining lines" },
  { id: "shipping", label: "Shipping Order", group: "Selling", hint: "One shipping order and its remaining lines" },
];

/** Shared Buying sources — usable from selling docs as map/copy. */
export const BUYING_LOAD_SLIP_SOURCES: LoadSlipOption[] = [
  { id: "pr", label: "Purchase Request", group: "Buying", hint: "One purchase request and its remaining lines" },
  { id: "po", label: "Purchase Order", group: "Buying", hint: "One purchase order and its remaining lines" },
  { id: "gr", label: "Purchase Receive", group: "Buying", hint: "One posted purchase receive and its unbilled lines" },
  { id: "rfq", label: "Supplier Quotation (RFQ)", group: "Buying", hint: "One supplier quotation and its remaining lines" },
];

/** New Sale / sales invoice — Selling fulfill + Buying map. */
export const SALES_LOAD_SLIP_OPTIONS: LoadSlipOption[] = [
  { id: "so", label: "Sales Order", group: "Selling", hint: "One confirmed sales order and its remaining lines" },
  { id: "quotation", label: "Quotation", group: "Selling", hint: "One quotation and its remaining lines" },
  { id: "shipping", label: "Shipping Order", group: "Selling", hint: "One shipping order and its remaining lines" },
  { id: "pr", label: "Purchase Request", group: "Buying", hint: MAP_HINT },
  { id: "po", label: "Purchase Order", group: "Buying", hint: MAP_HINT },
  { id: "gr", label: "Purchase Receive", group: "Buying", hint: MAP_HINT },
];

/** New Sales Order — Quotation fulfill + Buying map. */
export const SALES_ORDER_LOAD_SLIP_OPTIONS: LoadSlipOption[] = [
  { id: "quotation", label: "Quotation", group: "Selling", hint: "One quotation and its remaining lines" },
  { id: "pr", label: "Purchase Request", group: "Buying", hint: MAP_HINT },
  { id: "po", label: "Purchase Order", group: "Buying", hint: MAP_HINT },
];

/** New Quotation — prior quote / import + Buying map. */
export const QUOTATION_LOAD_SLIP_OPTIONS: LoadSlipOption[] = [
  { id: "quotation", label: "Prior Quotation", group: "Selling", hint: "Copy one quotation and its remaining lines" },
  { id: "pr", label: "Purchase Request", group: "Buying", hint: MAP_HINT },
  { id: "po", label: "Purchase Order", group: "Buying", hint: MAP_HINT },
  { id: "rfq", label: "RFQ (PDF / images)", group: "Import", hint: "Extract line items from vendor RFQ files" },
];

/** New Purchase Request — Selling demand + Buying map. */
export const PURCHASE_REQUEST_LOAD_SLIP_OPTIONS: LoadSlipOption[] = [
  { id: "so", label: "Sales Order", group: "Selling", hint: "One sales order and its remaining lines" },
  { id: "quotation", label: "Quotation", group: "Selling", hint: "One quotation and its remaining lines" },
  { id: "po", label: "Purchase Order", group: "Buying", hint: MAP_HINT },
];

/** New Purchase Order — Buying fulfill + Selling map. */
export const PURCHASE_ORDER_LOAD_SLIP_OPTIONS: LoadSlipOption[] = [
  { id: "pr", label: "Purchase Request", group: "Buying", hint: "One purchase request and its remaining lines" },
  { id: "rfq", label: "Supplier Quotation (RFQ)", group: "Buying", hint: "One supplier quotation and its remaining lines" },
  { id: "so", label: "Sales Order", group: "Selling", hint: MAP_HINT },
  { id: "quotation", label: "Quotation", group: "Selling", hint: MAP_HINT },
];

/** New Bill / supplier invoice — Buying fulfill + Selling map. */
export const PURCHASE_LOAD_SLIP_OPTIONS: LoadSlipOption[] = [
  { id: "po", label: "Purchase Order", group: "Buying", hint: "One purchase order and its remaining lines. Confirm Bill posts stock and serials." },
  { id: "gr", label: "Purchase Receive", group: "Buying", hint: "One posted purchase receive and its unbilled lines" },
  { id: "rfq", label: "Supplier Quotation (RFQ)", group: "Buying", hint: "One supplier quotation and its remaining lines" },
  { id: "so", label: "Sales Order", group: "Selling", hint: MAP_HINT },
  { id: "quotation", label: "Quotation", group: "Selling", hint: MAP_HINT },
];

/** Inventory After-Sales repair order. */
export const REPAIR_LOAD_SLIP_OPTIONS: LoadSlipOption[] = [
  { id: "so", label: "Sales Order", group: "Selling", hint: "One sales order and its remaining lines" },
  { id: "quotation", label: "Quotation", group: "Selling", hint: MAP_HINT },
  { id: "pr", label: "Purchase Request", group: "Buying", hint: MAP_HINT },
];

/** Map Load Slip option id → tenant module (hint only when soft-disable is requested). */
const LOAD_SLIP_MODULE: Record<string, string> = {
  quotation: "quotation",
  so: "sales_order",
  shipping: "sales_order",
  pr: "purchase_request",
  po: "purchase_order",
  gr: "purchase_order",
  rfq: "purchase_order",
};

/**
 * Soft-annotate options whose module is off. Default mode is "keep" — always show
 * every source so Load Slip stays flexible across workspaces.
 */
export function filterLoadSlipOptions(
  options: LoadSlipOption[],
  me: MeData | null | undefined,
  mode: "keep" | "omit" | "disable" = "keep",
): LoadSlipOption[] {
  if (mode === "keep") return options;
  return options
    .map((opt) => {
      const mod = LOAD_SLIP_MODULE[opt.id];
      if (!mod || isTenantModuleEnabled(me, mod)) return opt;
      if (mode === "disable") {
        return {
          ...opt,
          disabled: true,
          hint: "Module turned off — enable it under User Management → Module & Features",
        };
      }
      return null;
    })
    .filter((o): o is LoadSlipOption => o != null);
}
