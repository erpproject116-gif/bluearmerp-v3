package draftengine

import (
	"context"
	"errors"
	"testing"
	"time"
)

func TestRegistryPhaseAComplete(t *testing.T) {
	if err := mustPhaseAComplete(); err != nil {
		t.Fatal(err)
	}
	for _, id := range PhaseATypes {
		spec, ok := LookupType(id)
		if !ok {
			t.Fatalf("missing %s", id)
		}
		if spec.WritePermission == "" || spec.ModuleCode == "" || spec.SeedKind == "" {
			t.Fatalf("%s incomplete: %+v", id, spec)
		}
		if spec.Lines == nil || spec.Lines.MinLines < 1 {
			t.Fatalf("%s needs line spec", id)
		}
	}
}

func TestValidateDraft_QtyPartnerModuleFiscal(t *testing.T) {
	ctx := context.Background()
	closed := func(context.Context, int64, time.Time) error {
		return errors.New("That date is in a closed period.")
	}
	open := func(context.Context, int64, time.Time) error { return nil }

	base := Draft{
		TypeKey:    "quotation",
		PartnerID:  9,
		LocationID: 1,
		DocDate:    time.Date(2026, 12, 17, 0, 0, 0, 0, time.UTC),
		Lines:      []DraftLine{{ItemID: 1, Qty: 5}},
		ModuleOn:   true,
	}

	if probs := ValidateDraft(ctx, base, ValidateOptions{FiscalClosed: open}); len(probs) != 0 {
		t.Fatalf("expected clean draft, got %+v", probs)
	}

	badQty := base
	badQty.Lines = []DraftLine{{ItemID: 1, Qty: 0}}
	if !hasCode(ValidateDraft(ctx, badQty, ValidateOptions{FiscalClosed: open}), "qty_invalid") {
		t.Fatal("expected qty_invalid")
	}

	noPartner := base
	noPartner.PartnerID = 0
	if !hasCode(ValidateDraft(ctx, noPartner, ValidateOptions{FiscalClosed: open}), "missing_partner") {
		t.Fatal("expected missing_partner")
	}

	modOff := base
	modOff.ModuleOn = false
	if !hasCode(ValidateDraft(ctx, modOff, ValidateOptions{FiscalClosed: open}), "module_off") {
		t.Fatal("expected module_off")
	}

	fisc := base
	if !hasCode(ValidateDraft(ctx, fisc, ValidateOptions{FiscalClosed: closed}), "fiscal_closed") {
		t.Fatal("expected fiscal_closed")
	}
}

func hasCode(probs []Problem, code string) bool {
	for _, p := range probs {
		if p.Code == code {
			return true
		}
	}
	return false
}
