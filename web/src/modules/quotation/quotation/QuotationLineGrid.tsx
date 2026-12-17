import { createMemo, createSignal, Index, Show } from "solid-js";
import type { Accessor, Setter } from "solid-js";
import { apiFetch } from "../../../shared/api";
import { DecimalInput } from "../../../shared/DecimalInput";
import { formatAmount, parseNum } from "../../../shared/money";
import { resolveItemRate } from "../../../shared/useResolveItemRate";
import type { ItemSearchRow } from "../../../shared/ItemSearchModal";
import { resolveInventoryItemByCode } from "../../../shared/resolveInventoryItemByCode";
import { itemSpecAsLineDescription } from "../../../shared/itemLineSpecDescription";
import { defaultInputBasis, type TaxTypeMeta } from "../../../shared/taxcalc";
import { inputClass } from "../../../shared/SpreadsheetGrid";
import { DataTableScroll, ResizableTd, ResizableTh } from "../../../shared/ResizableTable";
import { useResizableColumns } from "../../../shared/useResizableColumns";
import { filterTaxLineColumns } from "../../../shared/taxLineGrid";
import { applyColumnLabels, useColumnLabelSettings } from "../../../shared/useColumnLabelSettings";
import { uiLabel } from "../../../shared/branding/uiLabel";
import { QUOTATION_ENTITY } from "../../../shared/entityTypes";
import { LineUnitSelect } from "../../../shared/LineUnitSelect";
import { QuotationItemSearchModal } from "./QuotationItemSearchModal";
import { SerialCellHint, SerialLineCell } from "../../../shared/SerialLineCell";
import { useToast } from "../../../shared/toast";

export type QuotationLineRow = {
  line_no: number;
  item_id?: number | null;
  item_code: string;
  item_name: string;
  description: string;
  qty: string;
  unit_id?: number | null;
  unit_code?: string;
  unit_price: string;
  input_basis: "vat_inc_unit" | "non_vat_unit";
  unit_non_vat: string;
  non_vat_total: string;
  tax_amount: string;
  unit_vat_inc: string;
  line_total: string;
  remark: string;
  track_serial?: boolean;
  serial_policy?: string;
  planned_serial_nos?: string[];
};

export function emptyQuotationLine(lineNo: number, salesPrice = "", inputBasis: QuotationLineRow["input_basis"] = "vat_inc_unit"): QuotationLineRow {
  return {
    line_no: lineNo,
    item_id: null,
    item_code: "",
    item_name: "",
    description: "",
    qty: "1",
    unit_id: null,
    unit_code: "",
    unit_price: salesPrice,
    input_basis: inputBasis,
    unit_non_vat: "",
    non_vat_total: "",
    tax_amount: "",
    unit_vat_inc: "",
    line_total: "",
    remark: "",
  };
}

const QUOTATION_LINE_COLUMNS = [
  { key: "line_no", header: "#", width: 40 },
  { key: "item_code", header: "Item Code", width: 100 },
  { key: "item_name", header: "Item Name", width: 140 },
  { key: "description", header: "Description", width: 140 },
  { key: "qty", header: "Qty", width: 72 },
  { key: "unit", header: "UoM", width: 80 },
  { key: "basis", header: "Basis", width: 100 },
  { key: "unit_price", header: "Unit Price", width: 100 },
  { key: "unit_non_vat", header: "Unit (Non-VAT)", width: 110 },
  { key: "non_vat_total", header: "Non-VAT Total", width: 110 },
  { key: "tax", header: "Tax", width: 90 },
  { key: "unit_vat_inc", header: "Unit (VAT inc.)", width: 110 },
  { key: "line_total", header: "Line Total", width: 110 },
  { key: "serials", header: "Serials", width: 180 },
  { key: "remark", header: "Remark", width: 120 },
  { key: "actions", header: "", width: 72 },
] as const;

/** Preview line amounts using Tax Management rate (server-authoritative). */
export async function previewQuotationLineAmounts(
  taxTypeId: number,
  line: Pick<QuotationLineRow, "qty" | "unit_price" | "input_basis">,
): Promise<Partial<QuotationLineRow>> {
  if (parseNum(line.qty) <= 0 || parseNum(line.unit_price) <= 0) return {};
  const res = await apiFetch<{
    unit_non_vat: number;
    non_vat_total: number;
    tax_amount: number;
    unit_vat_inc: number;
    line_total: number;
  }>(`/api/v1/quotation/tax-types/${taxTypeId}/preview`, {
    method: "POST",
    body: JSON.stringify({
      unit_price: parseNum(line.unit_price),
      qty: parseNum(line.qty),
      input_basis: line.input_basis,
    }),
  });
  if (!res.success || !res.data) return {};
  const d = res.data;
  return {
    unit_non_vat: String(d.unit_non_vat),
    non_vat_total: String(d.non_vat_total),
    tax_amount: String(d.tax_amount),
    unit_vat_inc: String(d.unit_vat_inc),
    line_total: String(d.line_total),
  };
}

/** Recompute all line tax/amount columns for a new transaction type. */
export async function recalculateQuotationLines(
  lines: QuotationLineRow[],
  taxTypeId: number,
  taxMeta: TaxTypeMeta,
): Promise<QuotationLineRow[]> {
  const basis = defaultInputBasis(taxMeta.tax_mode);
  return Promise.all(
    lines.map(async (ln) => {
      const merged: QuotationLineRow = { ...ln, input_basis: basis };
      if (parseNum(merged.qty) <= 0 || parseNum(merged.unit_price) <= 0) return merged;
      const amounts = await previewQuotationLineAmounts(taxTypeId, merged);
      return { ...merged, ...amounts };
    }),
  );
}

type Props = {
  lines: Accessor<QuotationLineRow[]>;
  onChange: Setter<QuotationLineRow[]>;
  taxTypeId: () => number | null;
  taxTypeMeta: () => TaxTypeMeta | null;
  locationId: () => number | null;
  partnerId?: () => number | null;
};

export function QuotationLineGrid(props: Props) {
  const toast = useToast();
  const [searchOpen, setSearchOpen] = createSignal(false);
  const [searchLineIdx, setSearchLineIdx] = createSignal<number | null>(null);

  const previewLine = async (line: QuotationLineRow): Promise<Partial<QuotationLineRow>> => {
    const taxId = props.taxTypeId();
    if (!taxId) return {};
    return previewQuotationLineAmounts(taxId, line);
  };

  const updateLine = async (idx: number, patch: Partial<QuotationLineRow>) => {
    const next = props.lines().map((ln, i) => (i === idx ? { ...ln, ...patch } : ln));
    props.onChange(next);
    const merged = next[idx];
    if (patch.qty !== undefined || patch.unit_price !== undefined || patch.input_basis !== undefined) {
      const amounts = await previewLine(merged);
      props.onChange(next.map((ln, i) => (i === idx ? { ...ln, ...amounts } : ln)));
    }
  };

  const addLine = () => {
    const meta = props.taxTypeMeta();
    const basis = meta ? defaultInputBasis(meta.tax_mode) : "vat_inc_unit";
    props.onChange([...props.lines(), emptyQuotationLine(props.lines().length + 1, "", basis)]);
  };

  const removeLine = (idx: number) => {
    const meta = props.taxTypeMeta();
    const basis = meta ? defaultInputBasis(meta.tax_mode) : "vat_inc_unit";
    const next = props.lines().filter((_, i) => i !== idx).map((ln, i) => ({ ...ln, line_no: i + 1 }));
    props.onChange(next.length ? next : [emptyQuotationLine(1, "", basis)]);
  };

  const openSearch = (idx: number) => {
    setSearchLineIdx(idx);
    setSearchOpen(true);
  };

  const applySingleItemAt = async (idx: number, item: ItemSearchRow) => {
    const meta = props.taxTypeMeta();
    const basis = meta ? defaultInputBasis(meta.tax_mode) : "vat_inc_unit";
    const pid = props.partnerId?.() ?? null;
    const rate = (await resolveItemRate(pid, item.id)) ?? item.sales_price ?? 0;
    const next = props.lines().map((ln, i) =>
      i === idx
        ? {
            ...ln,
            item_id: item.id,
            item_code: item.item_code,
            item_name: item.item_name,
            description: itemSpecAsLineDescription(item),
            unit_id: item.base_unit_id ?? null,
            unit_code: item.base_unit_code ?? "",
            unit_price: String(rate),
            input_basis: basis,
            track_serial: Boolean(item.track_serial),
            serial_policy: item.serial_policy ?? "required",
            planned_serial_nos: [],
          }
        : ln,
    );
    props.onChange(next);
    const amounts = await previewLine(next[idx]!);
    props.onChange(next.map((ln, i) => (i === idx ? { ...ln, ...amounts } : ln)));
  };

  const resolveItemCode = async (idx: number, rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;
    const current = props.lines()[idx];
    if (
      current?.item_id &&
      (current.item_code || "").trim().toLowerCase() === code.toLowerCase()
    ) {
      return;
    }
    const { item, error } = await resolveInventoryItemByCode(code);
    if (error) {
      toast.warning(error);
      return;
    }
    if (item) await applySingleItemAt(idx, item);
  };

  const applyItems = async (items: ItemSearchRow[]) => {
    const idx = searchLineIdx();
    if (idx == null) return;
    const meta = props.taxTypeMeta();
    const basis = meta ? defaultInputBasis(meta.tax_mode) : "vat_inc_unit";
    const pid = props.partnerId?.() ?? null;
    const current = [...props.lines()];
    const first = items[0];
    const rate0 = (await resolveItemRate(pid, first.id)) ?? first.sales_price ?? 0;
    current[idx] = {
      ...current[idx],
      item_id: first.id,
      item_code: first.item_code,
      item_name: first.item_name,
      description: itemSpecAsLineDescription(first),
      unit_id: first.base_unit_id ?? null,
      unit_code: first.base_unit_code ?? "",
      unit_price: String(rate0),
      input_basis: basis,
      track_serial: Boolean(first.track_serial),
      serial_policy: first.serial_policy ?? "required",
      planned_serial_nos: [],
    };
    for (let i = 1; i < items.length; i++) {
      const it = items[i];
      const rate = (await resolveItemRate(pid, it.id)) ?? it.sales_price ?? 0;
      current.push(emptyQuotationLine(current.length + 1, String(rate), basis));
      const last = current.length - 1;
      current[last] = {
        ...current[last],
        item_id: it.id,
        item_code: it.item_code,
        item_name: it.item_name,
        description: itemSpecAsLineDescription(it),
        unit_id: it.base_unit_id ?? null,
        unit_code: it.base_unit_code ?? "",
        track_serial: Boolean(it.track_serial),
        serial_policy: it.serial_policy ?? "required",
      };
    }
    const numbered = current.map((ln, i) => ({ ...ln, line_no: i + 1 }));
    props.onChange(numbered);
    void Promise.all(numbered.map((ln, i) => previewLine(ln).then((amounts) => ({ i, amounts })))).then((results) => {
      props.onChange((prev) =>
        prev.map((ln, i) => {
          const hit = results.find((r) => r.i === i);
          return hit ? { ...ln, ...hit.amounts } : ln;
        }),
      );
    });
  };

  const totals = () => {
    const lines = props.lines();
    return {
      qty: lines.reduce((s, ln) => s + parseNum(ln.qty), 0),
      nonVat: lines.reduce((s, ln) => s + parseNum(ln.non_vat_total), 0),
      tax: lines.reduce((s, ln) => s + parseNum(ln.tax_amount), 0),
      grand: lines.reduce((s, ln) => s + parseNum(ln.line_total), 0),
    };
  };

  const lineLabels = useColumnLabelSettings(`${QUOTATION_ENTITY.quotation}.lines`);

  const columns = createMemo(() => {
    props.taxTypeId();
    const base = filterTaxLineColumns(QUOTATION_LINE_COLUMNS, props.taxTypeMeta()?.tax_mode);
    return applyColumnLabels(base, lineLabels.columnLabel);
  });
  const hasCol = (key: string) => columns().some((c) => c.key === key);

  const { widthFor, onResizeStart, tableWidth } = useResizableColumns(() =>
    columns().map((c) => ({ key: c.key, width: c.width })),
  );

  return (
    <div class="col-span-full">
      <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-sm font-semibold text-text-primary">{uiLabel("lines.heading")}</h3>
          <p class="text-xs text-text-secondary">
            Unregistered products are allowed on quotations — type a name/code, or double-click Item Code to pick from inventory.
          </p>
        </div>
        <button
          type="button"
          class="min-h-11 rounded border border-stroke px-3 py-2 text-sm hover:bg-slate-50 sm:min-h-0 sm:px-2 sm:py-1 sm:text-xs"
          onClick={addLine}
        >
          {uiLabel("lines.add_button")}
        </button>
      </div>
      <Show when={!props.taxTypeId()}>
        <p class="mb-2 text-xs text-amber-700">{uiLabel("lines.tax_hint")}</p>
      </Show>
      <ul class="mb-2 space-y-2 sm:hidden">
        <Index each={props.lines()}>
          {(line, idx) => (
            <li class="rounded-xl border border-stroke bg-panel p-3">
              <div class="mb-2 flex items-start justify-between gap-2">
                <p class="m-0 text-sm font-medium text-text-primary">#{line().line_no}</p>
                <p class="m-0 shrink-0 text-sm font-semibold text-text-primary">{formatAmount(parseNum(line().line_total))}</p>
              </div>
              <div class="space-y-2">
                <input
                  class={`${inputClass} w-full`}
                  value={line().item_code}
                  placeholder="Code or tap to search"
                  title="Type a registered code and Tab/Enter to auto-fill, or double-click to search"
                  onDblClick={() => openSearch(idx)}
                  onInput={(e) =>
                    void updateLine(idx, {
                      item_code: e.currentTarget.value,
                      item_id: null,
                      track_serial: false,
                      planned_serial_nos: [],
                    })
                  }
                  onBlur={(e) => void resolveItemCode(idx, e.currentTarget.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void resolveItemCode(idx, e.currentTarget.value);
                    }
                  }}
                />
                <input
                  class={`${inputClass} w-full`}
                  value={line().item_name}
                  placeholder="Product name (required if not in inventory)"
                  onInput={(e) =>
                    void updateLine(idx, {
                      item_name: e.currentTarget.value,
                      item_id: null,
                      track_serial: false,
                      planned_serial_nos: [],
                    })
                  }
                />
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <p class="mb-1 text-xs text-text-secondary">Qty</p>
                    <DecimalInput mode="qty" class={`${inputClass} w-full text-right`} value={line().qty} onValue={(v) => void updateLine(idx, { qty: v })} />
                  </div>
                  <div>
                    <p class="mb-1 text-xs text-text-secondary">Unit price</p>
                    <DecimalInput class={`${inputClass} w-full text-right`} value={line().unit_price} onValue={(v) => void updateLine(idx, { unit_price: v })} />
                  </div>
                </div>
              </div>
              <button
                type="button"
                class="mt-3 min-h-11 w-full rounded-lg border border-stroke text-sm font-medium text-red-600 hover:bg-slate-50"
                onClick={() => removeLine(idx)}
              >
                Remove line
              </button>
            </li>
          )}
        </Index>
      </ul>
      <DataTableScroll class="hidden sm:block rounded-lg border border-stroke">
        <table class="erp-grid text-xs" style={{ width: `${tableWidth()}px`, "min-width": "100%" }}>
          <thead class="bg-slate-50 text-left uppercase text-text-secondary">
            <tr>
              {columns().map((c) => (
                <ResizableTh
                  columnKey={c.key}
                  width={widthFor(c.key)}
                  onResizeStart={onResizeStart}
                  resizable={c.key !== "actions"}
                  class={`px-2 py-2${c.key !== "unit" && (c.key.includes("unit") || c.key === "qty" || c.key === "tax" || c.key === "line_total" || c.key === "non_vat_total") ? " text-right" : ""}`}
                >
                  {c.header}
                </ResizableTh>
              ))}
            </tr>
          </thead>
          <tbody>
            <Index each={props.lines()}>
              {(line, idx) => (
                <tr>
                  <ResizableTd width={widthFor("line_no")} class="px-2 py-1">{line().line_no}</ResizableTd>
                  <ResizableTd width={widthFor("item_code")} class="px-2 py-1">
                    <input
                      class={`${inputClass} w-full`}
                      value={line().item_code}
                      placeholder="Code or dbl-click to search"
                      title="Type a registered code and Tab/Enter to auto-fill, or double-click to search"
                      onDblClick={() => openSearch(idx)}
                      onInput={(e) =>
                        void updateLine(idx, {
                          item_code: e.currentTarget.value,
                          item_id: null,
                          track_serial: false,
                          planned_serial_nos: [],
                        })
                      }
                      onBlur={(e) => void resolveItemCode(idx, e.currentTarget.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void resolveItemCode(idx, e.currentTarget.value);
                        }
                      }}
                    />
                  </ResizableTd>
                  <ResizableTd width={widthFor("item_name")} class="px-2 py-1">
                    <input
                      class={`${inputClass} w-full`}
                      value={line().item_name}
                      placeholder="Product name (required if not in inventory)"
                      onInput={(e) =>
                        void updateLine(idx, {
                          item_name: e.currentTarget.value,
                          item_id: null,
                          track_serial: false,
                          planned_serial_nos: [],
                        })
                      }
                    />
                  </ResizableTd>
                  <ResizableTd width={widthFor("description")} class="px-2 py-1">
                    <input class={`${inputClass} w-full`} value={line().description} onInput={(e) => void updateLine(idx, { description: e.currentTarget.value })} />
                  </ResizableTd>
                  <ResizableTd width={widthFor("qty")} class="px-2 py-1">
                    <DecimalInput mode="qty" class={`${inputClass} w-full text-right`} value={line().qty} onValue={(v) => void updateLine(idx, { qty: v })} />
                  </ResizableTd>
                  <ResizableTd width={widthFor("unit")} class="px-2 py-1">
                    <LineUnitSelect
                      unitId={line().unit_id}
                      unitCode={line().unit_code}
                      onChange={(u) => void updateLine(idx, { unit_id: u.unit_id, unit_code: u.unit_code })}
                    />
                  </ResizableTd>
                  <Show when={hasCol("basis")}>
                    <ResizableTd width={widthFor("basis")} class="px-2 py-1">
                      <select
                        class={inputClass}
                        value={line().input_basis}
                        onChange={(e) => void updateLine(idx, { input_basis: e.currentTarget.value as QuotationLineRow["input_basis"] })}
                      >
                        <option value="vat_inc_unit">VAT inc.</option>
                        <option value="non_vat_unit">Non-VAT</option>
                      </select>
                    </ResizableTd>
                  </Show>
                  <ResizableTd width={widthFor("unit_price")} class="px-2 py-1">
                    <DecimalInput class={`${inputClass} w-full text-right`} value={line().unit_price} onValue={(v) => void updateLine(idx, { unit_price: v })} />
                  </ResizableTd>
                  <Show when={hasCol("unit_non_vat")}>
                    <ResizableTd width={widthFor("unit_non_vat")} class="px-2 py-1 text-right">{formatAmount(parseNum(line().unit_non_vat))}</ResizableTd>
                  </Show>
                  <Show when={hasCol("non_vat_total")}>
                    <ResizableTd width={widthFor("non_vat_total")} class="px-2 py-1 text-right">{formatAmount(parseNum(line().non_vat_total))}</ResizableTd>
                  </Show>
                  <Show when={hasCol("tax")}>
                    <ResizableTd width={widthFor("tax")} class="px-2 py-1 text-right">{formatAmount(parseNum(line().tax_amount))}</ResizableTd>
                  </Show>
                  <Show when={hasCol("unit_vat_inc")}>
                    <ResizableTd width={widthFor("unit_vat_inc")} class="px-2 py-1 text-right">{formatAmount(parseNum(line().unit_vat_inc))}</ResizableTd>
                  </Show>
                  <ResizableTd width={widthFor("line_total")} class="px-2 py-1 text-right">{formatAmount(parseNum(line().line_total))}</ResizableTd>
                  <ResizableTd width={widthFor("serials")} class="px-2 py-1">
                    <Show when={line().item_id && line().track_serial} fallback={<SerialCellHint hasItem={Boolean(line().item_id)} />}>
                      <div class="space-y-1">
                        <p class="text-[10px] uppercase tracking-wide text-text-secondary">
                          Planned · optional on quotation
                        </p>
                        <SerialLineCell
                          mode="planned"
                          qty={parseNum(line().qty)}
                          plannedSerials={line().planned_serial_nos ?? []}
                          onChange={(serials) =>
                            void updateLine(idx, {
                              planned_serial_nos: serials,
                              qty: serials.length > 0 ? String(serials.length) : line().qty,
                            })
                          }
                        />
                      </div>
                    </Show>
                  </ResizableTd>
                  <ResizableTd width={widthFor("remark")} class="px-2 py-1">
                    <input class={`${inputClass} w-full`} value={line().remark} onInput={(e) => void updateLine(idx, { remark: e.currentTarget.value })} />
                  </ResizableTd>
                  <ResizableTd width={widthFor("actions")} class="px-2 py-1">
                    <button type="button" class="text-xs text-red-600 hover:underline" onClick={() => removeLine(idx)}>
                      Remove
                    </button>
                  </ResizableTd>
                </tr>
              )}
            </Index>
          </tbody>
          <tfoot class="bg-slate-50 font-semibold">
            <tr>
              <td colSpan={4} class="px-2 py-2 text-right">
                Totals
              </td>
              <td class="px-2 py-2 text-right">{totals().qty.toLocaleString("en-PH", { maximumFractionDigits: 4 })}</td>
              <td />
              <Show when={hasCol("basis")}>
                <td />
              </Show>
              <td />
              <Show when={hasCol("non_vat_total")}>
                <td class="px-2 py-2 text-right">{formatAmount(totals().nonVat)}</td>
              </Show>
              <Show when={hasCol("tax")}>
                <td class="px-2 py-2 text-right">{formatAmount(totals().tax)}</td>
              </Show>
              <Show when={hasCol("unit_vat_inc")}>
                <td />
              </Show>
              <td class="px-2 py-2 text-right">{formatAmount(totals().grand)}</td>
              <td colSpan={2} />
            </tr>
          </tfoot>
        </table>
      </DataTableScroll>

      <QuotationItemSearchModal
        open={searchOpen()}
        contextLocationId={props.locationId()}
        onClose={() => setSearchOpen(false)}
        onConfirm={applyItems}
      />
    </div>
  );
}
