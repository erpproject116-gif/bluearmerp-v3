import { Index, Show } from "solid-js";
import type { Accessor, Setter } from "solid-js";
import { A } from "@solidjs/router";
import { apiFetch } from "../../shared/api";
import { LookupCombo, type LookupOption } from "../../shared/LookupCombo";
import { ModalField } from "../../shared/ModalField";
import { inputClass } from "../../shared/SpreadsheetGrid";
import { fieldVisible, type FormFieldSetting } from "../../shared/useFormFieldSettings";
import { stockAdjustmentTrackingKind } from "./stockAdjustmentRules";

export type StockAdjustmentLineRow = {
  line_no: number;
  item_id: number | null;
  item_code: string;
  item_label: string;
  track_serial: boolean;
  track_lot: boolean;
  location_id: number | null;
  location_label: string;
  qty_delta: string;
};

export function emptyStockAdjustmentLine(lineNo: number): StockAdjustmentLineRow {
  return {
    line_no: lineNo,
    item_id: null,
    item_code: "",
    item_label: "",
    track_serial: false,
    track_lot: false,
    location_id: null,
    location_label: "",
    qty_delta: "",
  };
}

function trackedListHref(kind: "serial" | "lot", line: StockAdjustmentLineRow): string {
  const qs = new URLSearchParams({ item_id: String(line.item_id) });
  if (line.location_id) qs.set("location_id", String(line.location_id));
  const path = kind === "serial" ? "/app/inventory/serial-lot/registry" : "/app/inventory/serial-lot/lots";
  return `${path}?${qs}`;
}

async function fetchItems(q: string): Promise<LookupOption[]> {
  const qs = new URLSearchParams({ page: "1", pageSize: "20", status: "active" });
  if (q) qs.set("q", q);
  const res = await apiFetch<
    { id: number; item_code: string; item_name: string; track_serial: boolean; track_lot: boolean }[]
  >(`/api/v1/inventory/items?${qs}`);
  return (res.data ?? []).map((i) => ({
    id: i.id,
    label: `${i.item_code} — ${i.item_name}`,
    meta: {
      item_code: i.item_code,
      track_serial: i.track_serial,
      track_lot: i.track_lot,
    },
  }));
}

async function fetchLocations(q: string): Promise<LookupOption[]> {
  const qs = new URLSearchParams({ page: "1", pageSize: "20", status: "active" });
  if (q) qs.set("q", q);
  const res = await apiFetch<{ id: number; location_name: string }[]>(`/api/v1/inventory/locations?${qs}`);
  return (res.data ?? []).map((l) => ({ id: l.id, label: l.location_name }));
}

type Props = {
  lines: Accessor<StockAdjustmentLineRow[]>;
  onChange: Setter<StockAdjustmentLineRow[]>;
  disabled?: boolean;
  settings: () => Record<string, FormFieldSetting>;
};

export function StockAdjustmentLineGrid(props: Props) {
  const updateLine = (index: number, patch: Partial<StockAdjustmentLineRow>) => {
    props.onChange((prev) => prev.map((ln, i) => (i === index ? { ...ln, ...patch } : ln)));
  };

  const addLine = () => {
    props.onChange((prev) => [...prev, emptyStockAdjustmentLine(prev.length + 1)]);
  };

  const removeLine = (index: number) => {
    props.onChange((prev) =>
      prev.filter((_, i) => i !== index).map((ln, i) => ({ ...ln, line_no: i + 1 })),
    );
  };

  const header = (key: string, fallback: string) => props.settings()[key]?.label?.trim() || fallback;
  const show = (key: string) => fieldVisible(props.settings()[key], true);

  return (
    <div class="col-span-full space-y-2">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-semibold text-text-primary">Adjustment lines</h3>
        <Show when={!props.disabled}>
          <button
            type="button"
            class="min-h-11 rounded border border-stroke px-3 py-2 text-sm hover:bg-slate-50 sm:min-h-0 sm:px-2 sm:py-1 sm:text-xs"
            onClick={addLine}
          >
            + Line
          </button>
        </Show>
      </div>
      <ul class="space-y-2 sm:hidden">
        <Index each={props.lines()}>
          {(line, idx) => (
            <li class="rounded-xl border border-stroke bg-panel p-3">
              <p class="m-0 mb-2 text-sm font-medium text-text-primary">#{line().line_no}</p>
              <Show when={show("item_id")}>
                <div class="mb-2">
                  <p class="mb-1 text-xs text-text-secondary">{header("item_id", "Item")}</p>
                  <ModalField settings={props.settings} fieldKey="item_id" fallbackLabel="Item" fallbackRequired bare>
                    {(m) => (
                      <LookupCombo
                        label=""
                        value={() => line().item_label}
                        selectedId={() => line().item_id}
                        onInput={(v) => updateLine(idx, { item_label: v })}
                        onSelect={(o) =>
                          updateLine(idx, {
                            item_id: o.id,
                            item_code: String(o.meta?.item_code ?? ""),
                            item_label: o.label,
                            track_serial: o.meta?.track_serial === true,
                            track_lot: o.meta?.track_lot === true,
                            qty_delta: "",
                          })
                        }
                        onClear={() =>
                          updateLine(idx, {
                            item_id: null,
                            item_code: "",
                            item_label: "",
                            track_serial: false,
                            track_lot: false,
                            qty_delta: "",
                          })
                        }
                        fetchOptions={fetchItems}
                        disabled={props.disabled || m.disabled}
                      />
                    )}
                  </ModalField>
                </div>
              </Show>
              <Show when={show("location_id")}>
                <div class="mb-2">
                  <p class="mb-1 text-xs text-text-secondary">{header("location_id", "Location")}</p>
                  <ModalField settings={props.settings} fieldKey="location_id" fallbackLabel="Location" fallbackRequired bare>
                    {(m) => (
                      <LookupCombo
                        label=""
                        value={() => line().location_label}
                        selectedId={() => line().location_id}
                        onInput={(v) => updateLine(idx, { location_label: v })}
                        onSelect={(o) => updateLine(idx, { location_id: o.id, location_label: o.label })}
                        onClear={() => updateLine(idx, { location_id: null, location_label: "" })}
                        fetchOptions={fetchLocations}
                        disabled={props.disabled || m.disabled}
                      />
                    )}
                  </ModalField>
                </div>
              </Show>
              <Show when={show("qty_delta")}>
                <div class="mb-2">
                  <p class="mb-1 text-xs text-text-secondary">{header("qty_delta", "Quantity change")}</p>
                  <ModalField settings={props.settings} fieldKey="qty_delta" fallbackLabel="Quantity change" fallbackRequired bare>
                    {(m) => (
                      <input
                        type="number"
                        step="any"
                        class={`${inputClass} w-full`}
                        value={line().qty_delta}
                        disabled={props.disabled || m.disabled}
                        placeholder={m.placeholder}
                        onInput={(e) => updateLine(idx, { qty_delta: e.currentTarget.value })}
                        {...m.inputProps}
                      />
                    )}
                  </ModalField>
                </div>
              </Show>
              <Show when={!props.disabled && props.lines().length > 1}>
                <button
                  type="button"
                  class="min-h-11 w-full rounded-lg border border-stroke text-sm font-medium text-red-600 hover:bg-slate-50"
                  onClick={() => removeLine(idx)}
                >
                  Remove line
                </button>
              </Show>
            </li>
          )}
        </Index>
      </ul>
      <div class="hidden overflow-x-auto rounded-lg border border-stroke sm:block">
        <table class="min-w-full text-left text-sm">
          <thead class="bg-slate-50 text-text-secondary">
            <tr>
              <th class="px-2 py-2">#</th>
              <th class="px-2 py-2" classList={{ hidden: !show("item_id") }}>{header("item_id", "Item")}</th>
              <th class="px-2 py-2" classList={{ hidden: !show("location_id") }}>{header("location_id", "Location")}</th>
              <th class="px-2 py-2" classList={{ hidden: !show("qty_delta") }}>{header("qty_delta", "Quantity change")}</th>
              <th class="px-2 py-2" />
            </tr>
          </thead>
          <tbody>
            <Index each={props.lines()}>
              {(line, idx) => (
                <tr class="border-t border-stroke">
                  <td class="px-2 py-2 align-top">{line().line_no}</td>
                  <td class="min-w-[220px] px-2 py-2 align-top" classList={{ hidden: !show("item_id") }}>
                      <ModalField settings={props.settings} fieldKey="item_id" fallbackLabel="Item" fallbackRequired bare>
                        {(m) => (
                          <LookupCombo
                            label=""
                            value={() => line().item_label}
                            selectedId={() => line().item_id}
                            onInput={(v) => updateLine(idx, { item_label: v })}
                            onSelect={(o) =>
                              updateLine(idx, {
                                item_id: o.id,
                                item_code: String(o.meta?.item_code ?? ""),
                                item_label: o.label,
                                track_serial: o.meta?.track_serial === true,
                                track_lot: o.meta?.track_lot === true,
                                qty_delta: "",
                              })
                            }
                            onClear={() =>
                              updateLine(idx, {
                                item_id: null,
                                item_code: "",
                                item_label: "",
                                track_serial: false,
                                track_lot: false,
                                qty_delta: "",
                              })
                            }
                            fetchOptions={fetchItems}
                            disabled={props.disabled || m.disabled}
                          />
                        )}
                      </ModalField>
                    </td>
                    <td class="min-w-[180px] px-2 py-2 align-top" classList={{ hidden: !show("location_id") }}>
                      <ModalField settings={props.settings} fieldKey="location_id" fallbackLabel="Location" fallbackRequired bare>
                        {(m) => (
                          <LookupCombo
                            label=""
                            value={() => line().location_label}
                            selectedId={() => line().location_id}
                            onInput={(v) => updateLine(idx, { location_label: v })}
                            onSelect={(o) => updateLine(idx, { location_id: o.id, location_label: o.label })}
                            onClear={() => updateLine(idx, { location_id: null, location_label: "" })}
                            fetchOptions={fetchLocations}
                            disabled={props.disabled || m.disabled}
                          />
                        )}
                      </ModalField>
                    </td>
                    <td class="min-w-[120px] px-2 py-2 align-top" classList={{ hidden: !show("qty_delta") }}>
                      <ModalField settings={props.settings} fieldKey="qty_delta" fallbackLabel="Quantity change" fallbackRequired bare>
                        {(m) => (
                          <div>
                            <input
                              type="number"
                              step="any"
                              class={inputClass}
                              value={line().qty_delta}
                              disabled={props.disabled || m.disabled}
                              placeholder={m.placeholder}
                              onInput={(e) => updateLine(idx, { qty_delta: e.currentTarget.value })}
                              {...m.inputProps}
                            />
                            <Show when={stockAdjustmentTrackingKind(line()) !== "standard"}>
                              <p class="mt-1 text-xs text-text-secondary">
                                Serial number and lot number are optional. This save does not update them.
                              </p>
                              <div class="mt-1 flex flex-wrap gap-3 text-xs font-medium">
                                <Show when={line().track_serial}>
                                  <A href={trackedListHref("serial", line())} class="underline underline-offset-2">
                                    Open Serials
                                  </A>
                                </Show>
                                <Show when={line().track_lot}>
                                  <A href={trackedListHref("lot", line())} class="underline underline-offset-2">
                                    Open Lots
                                  </A>
                                </Show>
                              </div>
                            </Show>
                          </div>
                        )}
                      </ModalField>
                    </td>
                  <td class="px-2 py-2 align-top">
                    <Show when={!props.disabled && props.lines().length > 1}>
                      <button type="button" class="text-xs text-red-600 hover:underline" onClick={() => removeLine(idx)}>
                        Remove
                      </button>
                    </Show>
                  </td>
                </tr>
              )}
            </Index>
          </tbody>
        </table>
      </div>
    </div>
  );
}
