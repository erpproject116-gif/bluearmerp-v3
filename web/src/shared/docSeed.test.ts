import { beforeEach, describe, expect, it } from "vitest";
import {
  docSeedKey,
  docSeedLinePatch,
  hasDocSeed,
  stageDocSeed,
  takeDocSeed,
  takeSerialLotSeed,
  SERIAL_LOT_SEED_KEY,
} from "./docSeed";
import { takeMigImportSeed, MIG_IMPORT_SEED_KEY } from "./migrationCsvImport";

describe("docSeed", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("stageDocSeed is consumed once by takeDocSeed", () => {
    stageDocSeed("purchase_order", {
      lines: [{ item_id: 4, item_code: "S17BL", qty: 9.7, remarks: "Work order WO-1" }],
    });
    expect(hasDocSeed("purchase_order")).toBe(true);
    const seed = takeDocSeed("purchase_order");
    expect(seed?.lines?.[0]?.qty).toBe(9.7);
    expect(seed?.lines?.[0]?.remarks).toBe("Work order WO-1");
    expect(hasDocSeed("purchase_order")).toBe(false);
  });

  it("takeDocSeed consumes the seed exactly once", () => {
    sessionStorage.setItem(
      docSeedKey("sales_order"),
      JSON.stringify({ partner_id: 7, partner_name: "Acme", lines: [{ item_name: "Pen", qty: 1 }] }),
    );
    expect(hasDocSeed("sales_order")).toBe(true);
    const seed = takeDocSeed("sales_order");
    expect(seed?.partner_id).toBe(7);
    expect(seed?.lines?.[0]?.item_name).toBe("Pen");
    expect(hasDocSeed("sales_order")).toBe(false);
    expect(takeDocSeed("sales_order")).toBeNull();
  });

  it("purchases seed carries Smart Bill header fields", () => {
    stageDocSeed("purchases", {
      partner_name: "Acme Supplies",
      vendor_invoice_no: "SI-42",
      invoice_date: "2026-03-15",
      due_date: "2026-04-15",
      notes: "Scanned",
      needs_qty_review: true,
      lines: [{ item_name: "Widget", qty: 2, unit_price: 10 }],
    });
    const seed = takeDocSeed("purchases");
    expect(seed?.vendor_invoice_no).toBe("SI-42");
    expect(seed?.invoice_date).toBe("2026-03-15");
    expect(seed?.due_date).toBe("2026-04-15");
    expect(seed?.notes).toBe("Scanned");
    expect(seed?.lines?.[0]?.item_name).toBe("Widget");
    expect(takeDocSeed("purchases")).toBeNull();
  });

  it("purchases seed carries Phase 2 withholding lines", () => {
    stageDocSeed("purchases", {
      partner_name: "Vendor",
      withholding_lines: [{ tax_code_id: 9, base_amount: 1000, rate_pct: 1, atc_code: "WI010" }],
    });
    const seed = takeDocSeed("purchases");
    expect(seed?.withholding_lines?.[0]?.tax_code_id).toBe(9);
    expect(seed?.withholding_lines?.[0]?.atc_code).toBe("WI010");
    expect(takeDocSeed("purchases")).toBeNull();
  });

  it("takeDocSeed rejects malformed payloads", () => {
    sessionStorage.setItem(docSeedKey("sales"), "not-json{");
    expect(takeDocSeed("sales")).toBeNull();
    sessionStorage.setItem(docSeedKey("sales"), JSON.stringify({ lines: "nope" }));
    expect(takeDocSeed("sales")).toBeNull();
  });

  it("docSeedLinePatch maps seed fields to row fields", () => {
    const patch = docSeedLinePatch({
      item_id: 3,
      item_code: " PEN-01 ",
      item_name: "Pen",
      qty: 5,
      unit: "box",
      unit_id: null,
      unit_code: "",
      unit_price: 12.5,
      remarks: "urgent",
    });
    expect(patch.item_id).toBe(3);
    expect(patch.item_code).toBe("PEN-01");
    expect(patch.qty).toBe("5");
    expect(patch.unit_price).toBe("12.5");
    // Unresolved unit lands in the remark, not silently dropped.
    expect(patch.remark).toContain("urgent");
    expect(patch.remark).toContain("UOM: box");
  });

  it("docSeedLinePatch defaults qty to 1 and blank price for 0", () => {
    const patch = docSeedLinePatch({ item_name: "Pen", unit_price: 0 });
    expect(patch.qty).toBe("1");
    expect(patch.unit_price).toBe("");
  });

  it("takeSerialLotSeed consumes once and validates rows", () => {
    sessionStorage.setItem(
      SERIAL_LOT_SEED_KEY,
      JSON.stringify({ file_name: "s.csv", rows: [{ serial: "SN-1" }, { lot: "L-1" }] }),
    );
    const seed = takeSerialLotSeed();
    expect(seed?.rows?.length).toBe(2);
    expect(takeSerialLotSeed()).toBeNull();

    sessionStorage.setItem(SERIAL_LOT_SEED_KEY, JSON.stringify({ rows: "nope" }));
    expect(takeSerialLotSeed()).toBeNull();
  });

  it("takeMigImportSeed validates kind and consumes once", () => {
    sessionStorage.setItem(
      MIG_IMPORT_SEED_KEY,
      JSON.stringify({ kind: "items", file_name: "i.csv", csv_text: "item_name\nPen" }),
    );
    const seed = takeMigImportSeed();
    expect(seed?.kind).toBe("items");
    expect(takeMigImportSeed()).toBeNull();

    sessionStorage.setItem(MIG_IMPORT_SEED_KEY, JSON.stringify({ kind: "bogus" }));
    expect(takeMigImportSeed()).toBeNull();
  });
});
