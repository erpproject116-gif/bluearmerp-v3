import { For, Show } from "solid-js";
import type { DocumentLineRow } from "./documentLinePrint";
import { formatPeso } from "./money";
import { formatMoney } from "../modules/sales/sales/salesPrint";

type Props = {
  lines: DocumentLineRow[];
  currencyCode?: string;
  /** When true, amounts use document currency instead of peso symbol only. */
  useDocumentCurrency?: boolean;
};

function formatAmount(amount: number, currencyCode?: string, useDocumentCurrency?: boolean) {
  if (useDocumentCurrency && currencyCode) return formatMoney(amount, currencyCode);
  return formatPeso(amount);
}

export function InvoiceLineItemsTable(props: Props) {
  const money = (amount: number) => formatAmount(amount, props.currencyCode, props.useDocumentCurrency);
  const hasUnitCode = () => props.lines.some((ln) => (ln.unit_code ?? "").trim() !== "");

  return (
    <div class="rounded-lg border border-stroke bg-white">
      <div class="border-b border-stroke px-4 py-2">
        <h3 class="text-sm font-semibold text-text-primary">Item breakdown</h3>
        <p class="text-xs text-text-secondary">Same lines as on the sale or purchase document.</p>
      </div>
      <Show
        when={props.lines.length > 0}
        fallback={<p class="px-4 py-3 text-sm text-text-secondary">No line items on this document.</p>}
      >
        {/* Phone cards */}
        <ul class="space-y-2 p-3 sm:hidden">
          <For each={props.lines}>
            {(ln) => (
              <li class="rounded-xl border border-stroke bg-panel p-3 text-sm">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <p class="m-0 font-medium text-text-primary">
                      #{ln.line_no} · {ln.item_code || "—"}
                    </p>
                    <p class="m-0 break-words text-text-secondary">
                      {ln.item_name}
                      <Show when={ln.description}>
                        <span> — {ln.description}</span>
                      </Show>
                    </p>
                  </div>
                  <p class="m-0 shrink-0 font-semibold text-text-primary">{money(ln.line_total ?? 0)}</p>
                </div>
                <dl class="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                  <dt class="text-text-secondary">Qty</dt>
                  <dd class="m-0 text-right">
                    {ln.qty ?? 0}
                    <Show when={hasUnitCode()}> {ln.unit_code || ""}</Show>
                  </dd>
                  <dt class="text-text-secondary">Unit (non-VAT)</dt>
                  <dd class="m-0 text-right">{money(ln.unit_non_vat ?? 0)}</dd>
                  <dt class="text-text-secondary">Non-VAT total</dt>
                  <dd class="m-0 text-right">{money(ln.non_vat_total ?? 0)}</dd>
                  <dt class="text-text-secondary">Tax</dt>
                  <dd class="m-0 text-right">{money(ln.tax_amount ?? 0)}</dd>
                </dl>
              </li>
            )}
          </For>
        </ul>
        {/* Desktop table */}
        <div class="hidden overflow-x-auto sm:block">
          <table class="min-w-full text-sm">
            <thead class="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-text-secondary">
              <tr>
                <th class="px-3 py-2">#</th>
                <th class="px-3 py-2">Item code</th>
                <th class="px-3 py-2">Description</th>
                <th class="px-3 py-2 text-right">Qty</th>
                <Show when={hasUnitCode()}>
                  <th class="px-3 py-2">UoM</th>
                </Show>
                <th class="px-3 py-2 text-right">Unit price (non-VAT)</th>
                <th class="px-3 py-2 text-right">Non-VAT total</th>
                <th class="px-3 py-2 text-right">Tax</th>
                <th class="px-3 py-2 text-right">Line total</th>
              </tr>
            </thead>
            <tbody>
              <For each={props.lines}>
                {(ln) => (
                  <tr class="border-t border-stroke">
                    <td class="px-3 py-2">{ln.line_no}</td>
                    <td class="px-3 py-2 whitespace-nowrap">{ln.item_code || "—"}</td>
                    <td class="px-3 py-2">
                      {ln.item_name}
                      <Show when={ln.description}>
                        <span class="text-text-secondary"> — {ln.description}</span>
                      </Show>
                    </td>
                    <td class="px-3 py-2 text-right">{ln.qty ?? 0}</td>
                    <Show when={hasUnitCode()}>
                      <td class="px-3 py-2">{ln.unit_code || "—"}</td>
                    </Show>
                    <td class="px-3 py-2 text-right">{money(ln.unit_non_vat ?? 0)}</td>
                    <td class="px-3 py-2 text-right">{money(ln.non_vat_total ?? 0)}</td>
                    <td class="px-3 py-2 text-right">{money(ln.tax_amount ?? 0)}</td>
                    <td class="px-3 py-2 text-right font-medium">{money(ln.line_total ?? 0)}</td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      </Show>
    </div>
  );
}
