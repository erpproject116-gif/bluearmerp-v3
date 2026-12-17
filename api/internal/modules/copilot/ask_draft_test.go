package copilot

import (
	"testing"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/copilot/draftengine"
)

func TestOpenDraftType(t *testing.T) {
	if openDraftType("quotation") != "open_quotation" {
		t.Fatal(openDraftType("quotation"))
	}
	if openDraftType("sales_invoice") != "open_sales" {
		t.Fatal(openDraftType("sales_invoice"))
	}
}

func TestPartnerKindForType(t *testing.T) {
	if partnerKindForType("purchase_order") != "vendor" {
		t.Fatal("PO should be vendor")
	}
	if partnerKindForType("quotation") != "customer" {
		t.Fatal("quotation should be customer")
	}
}

func TestDraftRefuseHelpersReachable(t *testing.T) {
	r, ok := draftengine.RefusePayrollEmployeePOS("run payroll for this cutoff")
	if !ok || r.Message == "" {
		t.Fatalf("%+v", r)
	}
}
