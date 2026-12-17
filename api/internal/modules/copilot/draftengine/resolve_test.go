package draftengine

import "testing"

func sampleStore() ResolveStores {
	return ResolveStores{
		Partners: []PartnerHit{
			{ID: 1, Name: "SM Seaside", Kind: "customer", City: "Cebu", TenantID: 10, LastDocDate: "2026-12-03"},
			{ID: 2, Name: "SM City Cebu Seaside", Kind: "customer", City: "Cebu", TenantID: 10},
			{ID: 3, Name: "SM Seaside", Kind: "customer", City: "Other", TenantID: 99}, // other company
			{ID: 4, Name: "ABC Trading", Kind: "customer", TenantID: 10},
			{ID: 5, Name: "Acer Philippines", Kind: "vendor", TenantID: 10},
		},
		Items: []ItemHit{
			{ID: 11, Code: "LAP-A", Name: "Acer Aspire 5 Laptop", Unit: "pc", ListPrice: 42000, Cost: 30000, StockQty: 12, TenantID: 10},
			{ID: 12, Code: "LAP-B", Name: "Lenovo IdeaPad 3 Laptop", Unit: "pc", ListPrice: 38500, Cost: 28000, StockQty: 4, TenantID: 10},
			{ID: 13, Code: "LAP-C", Name: "HP 15s Laptop", Unit: "pc", ListPrice: 36900, Cost: 27000, StockQty: 0, TenantID: 10},
			{ID: 99, Code: "X", Name: "Other Co Laptop", ListPrice: 1, TenantID: 99},
		},
		Locations: []LocationHit{
			{ID: 100, Name: "Main", TenantID: 10},
			{ID: 101, Name: "Cebu", TenantID: 10},
			{ID: 102, Name: "Davao", TenantID: 10},
		},
	}
}

func TestResolvePartners_AmbiguousSMAndTenantScope(t *testing.T) {
	store := sampleStore()
	hits := ResolvePartners(store, 10, "sm seaside", "customer")
	if len(hits) != 2 {
		t.Fatalf("want 2 SM candidates in tenant 10, got %d %+v", len(hits), hits)
	}
	for _, h := range hits {
		if h.TenantID != 10 {
			t.Fatalf("leaked other tenant: %+v", h)
		}
	}
	none := ResolvePartners(store, 10, "only in other company xyz", "customer")
	if len(none) != 0 {
		t.Fatalf("expected none, got %+v", none)
	}
}

func TestResolveItems_LaptopsChoices(t *testing.T) {
	hits := ResolveItems(sampleStore(), 10, "laptops")
	if len(hits) < 3 {
		t.Fatalf("want ≥3 laptops, got %d", len(hits))
	}
	for _, h := range hits {
		if h.TenantID != 10 {
			t.Fatal("tenant leak")
		}
		if h.ListPrice <= 0 {
			t.Fatalf("missing price on %+v", h)
		}
	}
}

func TestResolveLocations_BranchLimited(t *testing.T) {
	store := sampleStore()
	// Cebu-only user
	hits := ResolveLocations(store, 10, "", []int64{101})
	if len(hits) != 1 || hits[0].Name != "Cebu" {
		t.Fatalf("got %+v", hits)
	}
	main := ResolveLocations(store, 10, "main", []int64{101})
	if len(main) != 0 {
		t.Fatalf("branch-limited user must not see Main, got %+v", main)
	}
}

func TestResolveSellingPrice_FlagsAndSameAsLast(t *testing.T) {
	item := ItemHit{ListPrice: 42000, Cost: 30000}
	said := 15000.0
	d := ResolveSellingPrice(&said, 0, item, true, "Last sale ₱41,500 on 3 Dec 2026, INV-0098")
	if d.Source != SourceUserSaid || !d.FlagBelowHalf || !d.FlagBelowCost {
		t.Fatalf("flags %+v", d)
	}
	if !d.SameAsLastOffer || d.SameAsLastLabel == "" {
		t.Fatal("same as last must be offer only")
	}
	d2 := ResolveSellingPrice(nil, 0, item, false, "")
	if d2.Source != SourceItemListPrice || d2.Price != 42000 {
		t.Fatalf("list price %+v", d2)
	}
}
