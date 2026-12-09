import { describe, expect, it } from "vitest";
import { SAMPLE_DATA_PAGE, SAMPLE_DATA_REMOVE_DIALOG } from "./sampleDataCopy";

describe("Sample data settings copy", () => {
  it("includes remove dialog counts wording and own-records promise", () => {
    expect(SAMPLE_DATA_REMOVE_DIALOG.title).toMatch(/Remove sample data/);
    expect(SAMPLE_DATA_REMOVE_DIALOG.ownRecords).toContain("stay exactly");
    expect(SAMPLE_DATA_REMOVE_DIALOG.sampleViewAdded).toContain("viewing sample data");
  });

  it("states apart-from-real note for workspaces with real data", () => {
    expect(SAMPLE_DATA_PAGE.realDataNote).toMatch(/never appears in your real reports/);
    expect(SAMPLE_DATA_PAGE.subtitle).toMatch(/kept apart/);
  });

  it("lists trial checklist item", () => {
    expect(SAMPLE_DATA_PAGE.checklistTrial).toMatch(/Remove sample data before you go live/);
  });
});