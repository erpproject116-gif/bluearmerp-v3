package draftengine

import (
	"context"
	"time"
)

// FiscalClosedFunc reports whether docDate falls in a closed fiscal year/period.
// Production wires fiscalyear.AssertDocDateOpen; tests inject a fake.
type FiscalClosedFunc func(ctx context.Context, tenantID int64, docDate time.Time) error

// ValidateOptions carries injectable checks so unit tests need no DB.
type ValidateOptions struct {
	TenantID     int64
	FiscalClosed FiscalClosedFunc
}

// ValidateDraft runs Phase A structural rules for a draft.
func ValidateDraft(ctx context.Context, d Draft, opts ValidateOptions) []Problem {
	spec, ok := LookupType(d.TypeKey)
	if !ok {
		return []Problem{{Field: "type", Code: "unknown_type", Message: "Unknown draft type."}}
	}
	var probs []Problem
	if !d.ModuleOn {
		probs = append(probs, Problem{
			Field:   "module",
			Code:    "module_off",
			Message: spec.Label + " is turned off for this workspace.",
		})
	}
	needsPartner := false
	for _, h := range spec.Header {
		if h.Name == "partner_id" && h.Required {
			needsPartner = true
			break
		}
	}
	if needsPartner && d.PartnerID <= 0 {
		probs = append(probs, Problem{
			Field:   "partner_id",
			Code:    "missing_partner",
			Message: "Pick a customer or supplier.",
		})
	}
	if spec.Lines != nil {
		if len(d.Lines) < spec.Lines.MinLines {
			probs = append(probs, Problem{
				Field:   "lines",
				Code:    "missing_lines",
				Message: "Add at least one line.",
			})
		}
		for i, line := range d.Lines {
			if spec.Lines.QtyRequired && line.Qty <= 0 {
				probs = append(probs, Problem{
					Field:   "lines",
					Code:    "qty_invalid",
					Message: "Quantity must be greater than zero.",
				})
				_ = i
				break
			}
		}
	}
	if !d.DocDate.IsZero() && opts.FiscalClosed != nil {
		if err := opts.FiscalClosed(ctx, opts.TenantID, d.DocDate); err != nil {
			probs = append(probs, Problem{
				Field:   "order_date",
				Code:    "fiscal_closed",
				Message: err.Error(),
			})
		}
	}
	return probs
}
