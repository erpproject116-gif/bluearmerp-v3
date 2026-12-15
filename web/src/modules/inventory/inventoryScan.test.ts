import { describe, expect, it } from "vitest";
import { applyInventoryScanToLines, resolveInventoryItemCode } from "./inventoryScan";
import { emptyStockAdjustmentLine } from "./StockAdjustmentLineGrid";

const plain = {
  id: 7,
  item_code: "SKU-1",
  item_name: "Widget",
  track_serial: false,
  track_lot: false,
};

const serial = { ...plain, id: 8, item_code: "SER-1", track_serial: true };

describe("inventoryScan", () => {
  it("resolves exact item_code case-insensitively", () => {
    expect(resolveInventoryItemCode("sku-1", [plain])).toEqual({ kind: "item", item: plain });
  });

  it("flags tracked items without applying lines", () => {
    expect(resolveInventoryItemCode("SER-1", [serial])).toEqual({ kind: "tracked", item: serial });
    expect(
      applyInventoryScanToLines({
        lines: [emptyStockAdjustmentLine(1)],
        item: serial,
        locationId: 1,
        locationLabel: "Main",
      }),
    ).toBeNull();
  });

  it("adds a line or increments qty_delta", () => {
    const first = applyInventoryScanToLines({
      lines: [emptyStockAdjustmentLine(1)],
      item: plain,
      locationId: 3,
      locationLabel: "Main",
    })!;
    expect(first).toHaveLength(1);
    expect(first[0]!.item_id).toBe(7);
    expect(first[0]!.qty_delta).toBe("1");

    const second = applyInventoryScanToLines({
      lines: first,
      item: plain,
      locationId: 3,
      locationLabel: "Main",
    })!;
    expect(second).toHaveLength(1);
    expect(second[0]!.qty_delta).toBe("2");
  });

  it("misses unknown codes", () => {
    expect(resolveInventoryItemCode("NOPE", [plain])).toEqual({ kind: "miss" });
  });
});
