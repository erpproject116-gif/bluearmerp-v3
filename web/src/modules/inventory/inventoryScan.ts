import type { StockAdjustmentLineRow } from "./StockAdjustmentLineGrid";
import { emptyStockAdjustmentLine } from "./StockAdjustmentLineGrid";

export type InventoryScanItem = {
  id: number;
  item_code: string;
  item_name: string;
  track_serial: boolean;
  track_lot: boolean;
};

export type InventoryScanResolve =
  | { kind: "item"; item: InventoryScanItem }
  | { kind: "tracked"; item: InventoryScanItem }
  | { kind: "miss" };

/** Exact item_code match (case-insensitive). Does not use POS catalog. */
export function resolveInventoryItemCode(
  code: string,
  catalog: InventoryScanItem[],
): InventoryScanResolve {
  const needle = code.trim().toLowerCase();
  if (!needle) return { kind: "miss" };
  const item = catalog.find((i) => i.item_code.trim().toLowerCase() === needle);
  if (!item) return { kind: "miss" };
  if (item.track_serial || item.track_lot) return { kind: "tracked", item };
  return { kind: "item", item };
}

/**
 * Mode A: add a line or increment qty_delta by 1 for the same item+location.
 * Returns null when the item is serial/lot tracked (caller should toast).
 */
export function applyInventoryScanToLines(opts: {
  lines: StockAdjustmentLineRow[];
  item: InventoryScanItem;
  locationId: number | null;
  locationLabel: string;
}): StockAdjustmentLineRow[] | null {
  if (opts.item.track_serial || opts.item.track_lot) return null;

  const locationId = opts.locationId;
  const existingIdx = opts.lines.findIndex(
    (ln) =>
      ln.item_id === opts.item.id &&
      (locationId == null ? ln.location_id == null : ln.location_id === locationId),
  );

  if (existingIdx >= 0) {
    return opts.lines.map((ln, i) => {
      if (i !== existingIdx) return ln;
      const prev = Number(ln.qty_delta);
      const next = (Number.isFinite(prev) ? prev : 0) + 1;
      return { ...ln, qty_delta: String(next) };
    });
  }

  const blankOnly =
    opts.lines.length === 1 &&
    opts.lines[0]!.item_id == null &&
    !String(opts.lines[0]!.qty_delta).trim();

  const newLine: StockAdjustmentLineRow = {
    ...emptyStockAdjustmentLine(blankOnly ? 1 : opts.lines.length + 1),
    item_id: opts.item.id,
    item_code: opts.item.item_code,
    item_label: `${opts.item.item_code} — ${opts.item.item_name}`,
    track_serial: false,
    track_lot: false,
    location_id: locationId,
    location_label: opts.locationLabel,
    qty_delta: "1",
  };

  if (blankOnly) return [newLine];
  return [...opts.lines, newLine].map((ln, i) => ({ ...ln, line_no: i + 1 }));
}
