package copilot

import (
	"encoding/json"
	"strings"
)

// docSeedSpec gates the approve-to-seed handoff for "open document" drafts:
// Approve returns a sanitized seed the create form consumes; the user still
// reviews and saves — Baiko never posts commercial documents.
type docSeedSpec struct {
	WritePermission string
	// SeedKind is the client sessionStorage suffix (bluearm.docSeed.<kind>).
	SeedKind string
}

var docSeedSpecs = map[string]docSeedSpec{
	"open_quotation":        {WritePermission: "quotation.quotations", SeedKind: "quotation"},
	"open_sales_order":      {WritePermission: "sales_order.sales_orders_new", SeedKind: "sales_order"},
	"open_sales":            {WritePermission: "sales.sales_new", SeedKind: "sales"},
	"open_purchase_request": {WritePermission: "purchase_request.purchase_requests_new", SeedKind: "purchase_request"},
	"open_rfq":              {WritePermission: "purchase_order.rfq_create", SeedKind: "rfq"},
	"open_purchase_order":   {WritePermission: "purchase_order.purchase_orders", SeedKind: "purchase_order"},
	"open_purchases":        {WritePermission: "purchases.purchases_new", SeedKind: "purchases"},
}

// sanitizeSeedLines bounds and allowlists document seed lines (shared by the
// RFQ quotation seed and the generalized doc seeds). Max 200 lines.
func sanitizeSeedLines(rawLines any) []any {
	if rawLines == nil {
		return nil
	}
	encoded, err := json.Marshal(rawLines)
	if err != nil {
		return nil
	}
	var lines []map[string]any
	if json.Unmarshal(encoded, &lines) != nil {
		return nil
	}
	if len(lines) > 200 {
		lines = lines[:200]
	}
	clean := make([]any, 0, len(lines))
	for _, line := range lines {
		itemName := boundedString(line["item_name"], 240)
		itemCode := boundedString(line["item_code"], 100)
		description := boundedString(line["description"], 12_000)
		if itemName == "" && itemCode == "" && description == "" {
			continue
		}
		qty, ok := toFloat(line["qty"])
		if !ok || qty <= 0 {
			qty = 1
		}
		unitPrice, ok := toFloat(line["unit_price"])
		if !ok || unitPrice < 0 {
			unitPrice = 0
		}
		row := map[string]any{
			"item_code":   itemCode,
			"item_name":   itemName,
			"description": description,
			"qty":         qty,
			"unit":        boundedString(line["unit"], 40),
			"unit_price":  unitPrice,
			"remarks":     boundedString(line["remarks"], 2_000),
		}
		if id, ok := toPositiveInt64(line["item_id"]); ok {
			row["item_id"] = id
		}
		if id, ok := toPositiveInt64(line["unit_id"]); ok {
			row["unit_id"] = id
		}
		if code := boundedString(line["unit_code"], 30); code != "" {
			row["unit_code"] = code
		}
		clean = append(clean, row)
	}
	return clean
}

// sanitizeDocSeedPayload allowlists the generalized document seed:
// partner + bounded lines + review flag + purchases header fields.
// ui/api and anything else is dropped.
func sanitizeDocSeedPayload(payload map[string]any) map[string]any {
	out := map[string]any{}
	if id, ok := toPositiveInt64(payload["partner_id"]); ok {
		out["partner_id"] = id
	}
	for _, key := range []string{"partner_name", "partner_code", "kind", "note", "hint"} {
		if value := boundedString(payload[key], 240); value != "" {
			out[key] = value
		}
	}
	// Purchases / Smart Bill header fields (Phase 1).
	if value := boundedString(payload["vendor_invoice_no"], 80); value != "" {
		out["vendor_invoice_no"] = value
	}
	if value := boundedString(payload["invoice_date"], 32); value != "" {
		out["invoice_date"] = value
	}
	if value := boundedString(payload["due_date"], 32); value != "" {
		out["due_date"] = value
	}
	if value := boundedString(payload["notes"], 2_000); value != "" {
		out["notes"] = value
	}
	if lines := sanitizeSeedLines(payload["lines"]); len(lines) > 0 {
		out["lines"] = lines
	}
	if wht := sanitizeWithholdingSeedLines(payload["withholding_lines"]); len(wht) > 0 {
		out["withholding_lines"] = wht
	}
	if flag, ok := payload["needs_qty_review"].(bool); ok && flag {
		out["needs_qty_review"] = true
	}
	return out
}

// sanitizeWithholdingSeedLines allowlists purchases WHT seed rows (Phase 2).
// Max 10 rows; requires tax_code_id and base_amount > 0.
func sanitizeWithholdingSeedLines(raw any) []any {
	if raw == nil {
		return nil
	}
	encoded, err := json.Marshal(raw)
	if err != nil {
		return nil
	}
	var rows []map[string]any
	if json.Unmarshal(encoded, &rows) != nil {
		return nil
	}
	if len(rows) > 10 {
		rows = rows[:10]
	}
	clean := make([]any, 0, len(rows))
	for _, row := range rows {
		id, ok := toPositiveInt64(row["tax_code_id"])
		if !ok {
			continue
		}
		base, ok := toFloat(row["base_amount"])
		if !ok || base <= 0 {
			continue
		}
		out := map[string]any{
			"tax_code_id": id,
			"base_amount": base,
		}
		if rate, ok := toFloat(row["rate_pct"]); ok && rate >= 0 {
			out["rate_pct"] = rate
		}
		if code := boundedString(row["code"], 40); code != "" {
			out["code"] = code
		}
		if atc := boundedString(row["atc_code"], 40); atc != "" {
			out["atc_code"] = atc
		}
		clean = append(clean, out)
	}
	return clean
}

// docSeedHasContent reports whether a sanitized doc-seed payload actually seeds
// anything (partner or lines) — pure navigation drafts skip the write gate.
func docSeedHasContent(payload map[string]any) bool {
	if _, ok := payload["partner_id"]; ok {
		return true
	}
	if s, ok := payload["partner_name"].(string); ok && strings.TrimSpace(s) != "" {
		return true
	}
	if lines, ok := payload["lines"].([]any); ok && len(lines) > 0 {
		return true
	}
	return false
}
