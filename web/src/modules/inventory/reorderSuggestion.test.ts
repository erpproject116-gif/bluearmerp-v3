import { describe, expect, it } from "vitest";
import {
  alertSelectionKey,
  alertsToPurchaseRequestSeed,
  crossLocationSelectionError,
} from "./reorderSuggestion";
import type { LowStockAlertRow } from "../../shared/reports/useModuleReports";

function row(partial: Partial<LowStockAlertRow> & Pick<LowStockAlertRow, "item_id" | "location_id">): LowStockAlertRow {
  return {
    item_code: "SKU",
    item_name: "Item",
    location_name: "Main",
    qty_on_hand: 1,
    reorder_level: 5,
    shortfall: 4,
    ...partial,
  };
}

describe("reorderSuggestion", () => {
  it("builds selection keys per item+location", () => {
    expect(alertSelectionKey({ item_id: 1, location_id: 2 })).toBe("1:2");
  });

  it("allows same-location selection", () => {
    expect(
      crossLocationSelectionError([
        row({ item_id: 1, location_id: 9, location_name: "A" }),
        row({ item_id: 2, location_id: 9, location_name: "A" }),
      ]),
    ).toBeNull();
  });

  it("blocks cross-location selection", () => {
    const msg = crossLocationSelectionError([
      row({ item_id: 1, location_id: 9, location_name: "A" }),
      row({ item_id: 2, location_id: 8, location_name: "B" }),
    ]);
    expect(msg).toMatch(/one location/i);
  });

  it("maps shortfall into docSeed lines", () => {
    const seed = alertsToPurchaseRequestSeed([
      row({ item_id: 10, item_code: "A1", item_name: "Alpha", location_id: 1, shortfall: 3.5 }),
    ]);
    expect(seed.lines).toEqual([
      { item_id: 10, item_code: "A1", item_name: "Alpha", qty: 3.5 },
    ]);
    expect(seed.needs_qty_review).toBe(true);
  });
});
