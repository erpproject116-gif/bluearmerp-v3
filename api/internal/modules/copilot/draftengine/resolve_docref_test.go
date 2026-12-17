package draftengine

import "testing"

func TestCapOpenQty(t *testing.T) {
	q, capped := CapOpenQty(5, 3)
	if q != 3 || !capped {
		t.Fatalf("got %v capped=%v", q, capped)
	}
	q, capped = CapOpenQty(2, 3)
	if q != 2 || capped {
		t.Fatalf("got %v capped=%v", q, capped)
	}
}

func TestResolveDocRefs_TenantScoped(t *testing.T) {
	docs := []DocRefHit{
		{ID: 1, Number: "SO-0045", Kind: "sales_order", TenantID: 10, OpenQty: 5},
		{ID: 2, Number: "SO-0045", Kind: "sales_order", TenantID: 99, OpenQty: 9},
	}
	hits := ResolveDocRefs(docs, 10, "SO-0045")
	if len(hits) != 1 || hits[0].TenantID != 10 {
		t.Fatalf("%+v", hits)
	}
}

func TestPhaseBRegistered(t *testing.T) {
	for _, id := range PhaseBTypes {
		if _, ok := LookupType(id); !ok {
			t.Fatalf("missing Phase B type %s", id)
		}
	}
	if IsTypeSupported("stock_transfer") {
		t.Fatal("Phase B off by default")
	}
	PhaseBEnabled = true
	defer func() { PhaseBEnabled = false }()
	if !IsTypeSupported("stock_transfer") {
		t.Fatal("expected supported when PhaseBEnabled")
	}
}
