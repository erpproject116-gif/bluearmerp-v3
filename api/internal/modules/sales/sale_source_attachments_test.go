package sales

import (
	"testing"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/secguard"
)

func TestSourceAttachmentDocIDsFromBody_HeaderAndLines(t *testing.T) {
	soID := int64(42)
	soLine := int64(1001)
	quoLine := int64(2002)
	body := saleBody{
		SourceSalesOrderID: &soID,
		Lines: []saleLineBody{
			{LineNo: 1, SourceSalesOrderLineID: &soLine},
			{LineNo: 2, SourceQuotationLineID: &quoLine},
		},
	}
	soIDs, quoIDs := sourceAttachmentDocIDsFromBody(
		body,
		func(lineID int64) (int64, bool) {
			if lineID == soLine {
				return 77, true
			}
			return 0, false
		},
		func(lineID int64) (int64, bool) {
			if lineID == quoLine {
				return 88, true
			}
			return 0, false
		},
	)
	if _, ok := soIDs[42]; !ok {
		t.Fatalf("expected header SO 42, got %#v", soIDs)
	}
	if _, ok := soIDs[77]; !ok {
		t.Fatalf("expected line-resolved SO 77, got %#v", soIDs)
	}
	if _, ok := quoIDs[88]; !ok {
		t.Fatalf("expected quotation 88, got %#v", quoIDs)
	}
}

func TestSourceAttachmentDocIDsFromBody_Empty(t *testing.T) {
	soIDs, quoIDs := sourceAttachmentDocIDsFromBody(saleBody{}, nil, nil)
	if len(soIDs) != 0 || len(quoIDs) != 0 {
		t.Fatalf("expected empty maps, got so=%#v quo=%#v", soIDs, quoIDs)
	}
}

func TestSaleCreateMessage(t *testing.T) {
	if got := saleCreateMessage(0); got != "Created." {
		t.Errorf("got %q", got)
	}
	if got := saleCreateMessage(3); got != "Created. Copied 3 attachment(s) from source document(s)." {
		t.Errorf("got %q", got)
	}
}


func TestApplyAttachmentTenantGuard_EnforceDropsForeign(t *testing.T) {
	all := map[int64]struct{}{1: {}, 2: {}}
	kept := map[int64]struct{}{1: {}}
	rejected := []int64{2}
	got := applyAttachmentTenantGuard(secguard.Enforce, "test", 9, kept, rejected, all)
	if _, ok := got[2]; ok {
		t.Fatalf("enforce must drop foreign id 2, got %#v", got)
	}
	if _, ok := got[1]; !ok {
		t.Fatalf("enforce must keep owned id 1, got %#v", got)
	}
}

func TestApplyAttachmentTenantGuard_LogKeepsAll(t *testing.T) {
	all := map[int64]struct{}{1: {}, 2: {}}
	kept := map[int64]struct{}{1: {}}
	got := applyAttachmentTenantGuard(secguard.Log, "test", 9, kept, []int64{2}, all)
	if len(got) != 2 {
		t.Fatalf("log mode must keep all ids, got %#v", got)
	}
}

func TestApplyAttachmentTenantGuard_NoRejected(t *testing.T) {
	all := map[int64]struct{}{1: {}}
	got := applyAttachmentTenantGuard(secguard.Enforce, "test", 9, all, nil, all)
	if len(got) != 1 {
		t.Fatalf("got %#v", got)
	}
}
