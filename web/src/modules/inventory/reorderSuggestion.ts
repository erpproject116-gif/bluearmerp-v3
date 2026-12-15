import type { DocSeed, DocSeedLine } from "../../shared/docSeed";
import type { LowStockAlertRow } from "../../shared/reports/useModuleReports";

export type AlertSelectionKey = string;

export function alertSelectionKey(row: Pick<LowStockAlertRow, "item_id" | "location_id">): AlertSelectionKey {
  return `${row.item_id}:${row.location_id}`;
}

/** Returns an error message when selected rows span more than one location; otherwise null. */
export function crossLocationSelectionError(
  rows: Array<Pick<LowStockAlertRow, "location_id" | "location_name">>,
): string | null {
  if (rows.length === 0) return null;
  const first = rows[0]!.location_id;
  if (rows.every((r) => r.location_id === first)) return null;
  return "Pick items from one location only. Open orders are not deducted from the suggested qty.";
}

export function alertsToPurchaseRequestSeed(rows: LowStockAlertRow[]): DocSeed {
  const lines: DocSeedLine[] = rows.map((row) => ({
    item_id: row.item_id,
    item_code: row.item_code,
    item_name: row.item_name,
    qty: row.shortfall > 0 ? row.shortfall : 1,
  }));
  return { lines, needs_qty_review: true };
}
