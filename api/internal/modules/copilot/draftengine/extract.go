package draftengine

import (
	"fmt"
	"regexp"
	"strings"
	"time"
)

// ExtractedLine is text spans for one line (no ids).
type ExtractedLine struct {
	ItemText  string   `json:"item_text"`
	Qty       *float64 `json:"qty,omitempty"`
	UnitText  string   `json:"unit_text,omitempty"`
	PriceSaid *float64 `json:"price_said,omitempty"`
}

// ExtractedFields are model-filled text spans for a type.
type ExtractedFields struct {
	CustomerText string          `json:"customer_text,omitempty"`
	SupplierText string          `json:"supplier_text,omitempty"`
	LocationText string          `json:"location_text,omitempty"`
	DateSaid     string          `json:"date_said,omitempty"`
	DeliverySaid string          `json:"delivery_said,omitempty"`
	DueSaid      string          `json:"due_said,omitempty"`
	DocRefText   string          `json:"doc_ref_text,omitempty"`
	Notes        string          `json:"notes,omitempty"`
	Lines        []ExtractedLine `json:"lines,omitempty"`
}

// ExtractResult combines model spans with deterministic parser cross-checks.
type ExtractResult struct {
	Fields        ExtractedFields
	ParsedQty     float64
	ParsedQtyOK   bool
	ParsedMoney   float64
	ParsedMoneyOK bool
	ParsedDate    time.Time
	ParsedDateOK  bool
	DateNote      string
	Ask           string // non-empty when model and parser disagree or date is ambiguous
}

// DraftFieldFiller is the model step (fakeable in tests).
type DraftFieldFiller interface {
	FillDraftFields(typeKey, userMessage string) (ExtractedFields, error)
}

var docRefRe = regexp.MustCompile(`(?i)\b(?:Q|SO|PO|PR|INV|GR)-?\d{2,}\b`)

// ExtractDraftFields runs fill_draft_fields then cross-checks qty/money/dates.
func ExtractDraftFields(filler DraftFieldFiller, typeKey, userMessage string, now time.Time) (ExtractResult, error) {
	if filler == nil {
		return ExtractResult{}, fmt.Errorf("draftengine: nil filler")
	}
	fields, err := filler.FillDraftFields(typeKey, userMessage)
	if err != nil {
		return ExtractResult{}, err
	}
	fields = sanitizeExtracted(fields)
	res := ExtractResult{Fields: fields}

	qty, qtyOK := ParseQty(userMessage)
	res.ParsedQty, res.ParsedQtyOK = qty, qtyOK
	if qtyOK && len(fields.Lines) > 0 && fields.Lines[0].Qty != nil {
		if absFloat(*fields.Lines[0].Qty-qty) > 0.001 {
			res.Ask = "I got two different quantities — which is right?"
		}
	} else if qtyOK && len(fields.Lines) > 0 && fields.Lines[0].Qty == nil {
		q := qty
		fields.Lines[0].Qty = &q
		res.Fields = fields
	}

	money, moneyOK := ParseMoney(userMessage)
	res.ParsedMoney, res.ParsedMoneyOK = money, moneyOK
	if moneyOK && len(fields.Lines) > 0 && fields.Lines[0].PriceSaid != nil {
		if absFloat(*fields.Lines[0].PriceSaid-money) > 0.01 {
			if res.Ask == "" {
				res.Ask = "I got two different prices — which is right?"
			}
		}
	}

	dateText := fields.DeliverySaid
	if dateText == "" {
		dateText = fields.DateSaid
	}
	if dateText == "" {
		dateText = userMessage
	}
	d, dok, note := ParseManilaDate(dateText, now)
	res.ParsedDate, res.ParsedDateOK, res.DateNote = d, dok, note
	if note == "ambiguous_next_weekday" {
		res.Ask = "Which Friday — this week or next?"
	}
	return res, nil
}

func sanitizeExtracted(f ExtractedFields) ExtractedFields {
	f.CustomerText = trimCap(f.CustomerText, 200)
	f.SupplierText = trimCap(f.SupplierText, 200)
	f.LocationText = trimCap(f.LocationText, 120)
	f.DateSaid = trimCap(f.DateSaid, 80)
	f.DeliverySaid = trimCap(f.DeliverySaid, 80)
	f.DueSaid = trimCap(f.DueSaid, 80)
	f.DocRefText = trimCap(f.DocRefText, 80)
	f.Notes = trimCap(f.Notes, 500)
	if len(f.Lines) > 50 {
		f.Lines = f.Lines[:50]
	}
	for i := range f.Lines {
		f.Lines[i].ItemText = trimCap(f.Lines[i].ItemText, 200)
		f.Lines[i].UnitText = trimCap(f.Lines[i].UnitText, 40)
	}
	return f
}

func trimCap(s string, n int) string {
	s = strings.TrimSpace(s)
	if len(s) > n {
		return s[:n]
	}
	return s
}

func absFloat(v float64) float64 {
	if v < 0 {
		return -v
	}
	return v
}

// FakeFiller returns fixed ExtractedFields (unit tests).
type FakeFiller struct {
	Fields ExtractedFields
	Err    error
}

func (f FakeFiller) FillDraftFields(typeKey, userMessage string) (ExtractedFields, error) {
	if f.Err != nil {
		return ExtractedFields{}, f.Err
	}
	return f.Fields, nil
}

// HeuristicFiller is a deterministic stand-in for A.3 tests (John's sentence) without a live model.
// Production wires the medium model in a later adapter.
type HeuristicFiller struct{}

func (HeuristicFiller) FillDraftFields(typeKey, userMessage string) (ExtractedFields, error) {
	lower := strings.ToLower(userMessage)
	out := ExtractedFields{}
	if strings.Contains(lower, "sm seaside") {
		out.CustomerText = "sm seaside"
	} else if strings.Contains(lower, "abc trading") {
		out.CustomerText = "ABC Trading"
	}
	if strings.Contains(lower, "acer") {
		out.SupplierText = "Acer Philippines"
	}
	item := ""
	switch {
	case strings.Contains(lower, "laptop"):
		item = "laptops"
	case strings.Contains(lower, "bond paper"):
		item = "bond paper"
	case strings.Contains(lower, "printer"):
		item = "printer"
	case strings.Contains(lower, "hp 680"):
		item = "HP 680"
	}
	qty, ok := ParseQty(userMessage)
	line := ExtractedLine{ItemText: item}
	if ok {
		q := qty
		line.Qty = &q
	}
	if item != "" || line.Qty != nil {
		out.Lines = []ExtractedLine{line}
	}
	if strings.Contains(lower, "bukas") {
		out.DeliverySaid = "bukas"
	}
	if strings.Contains(lower, "next friday") {
		out.DeliverySaid = "next Friday"
	}
	if m := docRefRe.FindString(userMessage); m != "" {
		out.DocRefText = m
	}
	_ = typeKey
	return out, nil
}
