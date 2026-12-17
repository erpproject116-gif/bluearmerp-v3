package draftengine

import (
	"testing"
	"time"
)

func TestExtractJohnSentence_FakeModel(t *testing.T) {
	now := time.Date(2026, 12, 17, 12, 0, 0, 0, ManilaLocation())
	msg := "create me a quotaion for sm seaside they want to order 5 laptops"
	qty := 5.0
	fake := FakeFiller{Fields: ExtractedFields{
		CustomerText: "sm seaside",
		Lines:        []ExtractedLine{{ItemText: "laptops", Qty: &qty}},
	}}
	res, err := ExtractDraftFields(fake, "quotation", msg, now)
	if err != nil {
		t.Fatal(err)
	}
	if res.Fields.CustomerText != "sm seaside" {
		t.Fatalf("customer_text=%q", res.Fields.CustomerText)
	}
	if len(res.Fields.Lines) != 1 || res.Fields.Lines[0].ItemText != "laptops" {
		t.Fatalf("lines=%+v", res.Fields.Lines)
	}
	if res.Fields.Lines[0].Qty == nil || *res.Fields.Lines[0].Qty != 5 {
		t.Fatalf("qty=%v", res.Fields.Lines[0].Qty)
	}
	if !res.ParsedQtyOK || res.ParsedQty != 5 {
		t.Fatalf("parsed qty=%v ok=%v", res.ParsedQty, res.ParsedQtyOK)
	}
}

func TestExtractHeuristic_JohnSentence(t *testing.T) {
	now := time.Date(2026, 12, 17, 12, 0, 0, 0, ManilaLocation())
	msg := "create me a quotaion for sm seaside they want to order 5 laptops"
	res, err := ExtractDraftFields(HeuristicFiller{}, "quotation", msg, now)
	if err != nil {
		t.Fatal(err)
	}
	if res.Fields.CustomerText != "sm seaside" || len(res.Fields.Lines) == 0 || res.Fields.Lines[0].ItemText != "laptops" {
		t.Fatalf("got %+v", res.Fields)
	}
	if res.Fields.Lines[0].Qty == nil || *res.Fields.Lines[0].Qty != 5 {
		t.Fatalf("qty=%v", res.Fields.Lines[0].Qty)
	}
}

func TestParseManilaDate_FixedClock(t *testing.T) {
	now := time.Date(2026, 12, 17, 12, 0, 0, 0, ManilaLocation()) // Thursday
	d, ok, _ := ParseManilaDate("deliver bukas", now)
	if !ok || d.Day() != 18 || d.Month() != time.December {
		t.Fatalf("bukas → %v ok=%v", d, ok)
	}
	d, ok, _ = ParseManilaDate("end of month", now)
	if !ok || d.Day() != 31 {
		t.Fatalf("eom → %v", d)
	}
	_, ok, note := ParseManilaDate("next Friday", now)
	if ok || note != "ambiguous_next_weekday" {
		t.Fatalf("next Friday should ask, ok=%v note=%s", ok, note)
	}
}

func TestParseMoneyAndQty(t *testing.T) {
	if v, ok := ParseMoney("₱42,000"); !ok || v != 42000 {
		t.Fatalf("money=%v ok=%v", v, ok)
	}
	if v, ok := ParseMoney("25k"); !ok || v != 25000 {
		t.Fatalf("25k=%v", v)
	}
	if v, ok := ParseQty("limang laptops"); !ok || v != 5 {
		t.Fatalf("lima=%v ok=%v", v, ok)
	}
}

func TestExtractQtyDisagreementAsks(t *testing.T) {
	now := time.Date(2026, 12, 17, 12, 0, 0, 0, ManilaLocation())
	wrong := 3.0
	fake := FakeFiller{Fields: ExtractedFields{
		CustomerText: "sm seaside",
		Lines:        []ExtractedLine{{ItemText: "laptops", Qty: &wrong}},
	}}
	res, err := ExtractDraftFields(fake, "quotation", "5 laptops for sm seaside", now)
	if err != nil {
		t.Fatal(err)
	}
	if res.Ask == "" {
		t.Fatal("expected ask on qty disagreement")
	}
}
