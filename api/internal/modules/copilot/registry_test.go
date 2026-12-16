package copilot

import "testing"

func TestLookupTool_Unknown(t *testing.T) {
	if _, ok := LookupTool("drop_database"); ok {
		t.Fatal("unknown tool must not be registered")
	}
}

func TestLookupTool_FindStock(t *testing.T) {
	m, ok := LookupTool("find_stock")
	if !ok || !m.BranchData {
		t.Fatalf("find_stock meta: %+v ok=%v", m, ok)
	}
}
