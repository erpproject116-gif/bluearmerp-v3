package purchases

import "testing"

func TestExtractBillWithholdingHintsATC(t *testing.T) {
	text := "ACME SUPPLIES\nInvoice No SI-1\nEWT @ 1% ATC WI010\nTaxable base: 10,000.00\nAmount Due: 11,200.00"
	hints := extractBillWithholdingHints(text)
	if len(hints) == 0 {
		t.Fatal("expected at least one WHT hint")
	}
	found := false
	for _, h := range hints {
		if h.ATCCode == "WI010" {
			found = true
			if h.RatePct != 1 {
				t.Fatalf("rate = %v, want 1", h.RatePct)
			}
			if h.BaseAmount != 10000 {
				t.Fatalf("base = %v, want 10000", h.BaseAmount)
			}
		}
	}
	if !found {
		t.Fatalf("WI010 not found in %#v", hints)
	}
}

func TestExtractBillWithholdingHintsRateOnly(t *testing.T) {
	text := "Official Receipt\nCreditable withholding tax 2%\nTaxable base 5000"
	hints := extractBillWithholdingHints(text)
	if len(hints) != 1 {
		t.Fatalf("got %d hints, want 1", len(hints))
	}
	if hints[0].RatePct != 2 || hints[0].BaseAmount != 5000 {
		t.Fatalf("unexpected hint %#v", hints[0])
	}
}

func TestFindWHTCodeByATC(t *testing.T) {
	codes := []whtCodeRow{
		{ID: 1, Code: "EWT1", ATC: "WI010", RatePct: 1},
		{ID: 2, Code: "EWT2", ATC: "WI020", RatePct: 2},
	}
	row, ok := findWHTCode(codes, "WI010", 0)
	if !ok || row.ID != 1 {
		t.Fatalf("ATC match failed: ok=%v row=%#v", ok, row)
	}
	row, ok = findWHTCode(codes, "", 2)
	if !ok || row.ID != 2 {
		t.Fatalf("rate-only match failed: ok=%v row=%#v", ok, row)
	}
}
