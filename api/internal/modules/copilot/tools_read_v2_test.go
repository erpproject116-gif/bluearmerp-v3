package copilot

import "testing"

func TestP14ToolsRegisteredWithSchemas(t *testing.T) {
	for _, name := range []string{
		"customer_summary", "sales_summary", "top_debtors", "low_stock",
		"po_status", "pending_approvals", "item_price_history", "document_lookup",
	} {
		m, ok := LookupTool(name)
		if !ok {
			t.Fatalf("missing %s", name)
		}
		if m.Risk != "read" {
			t.Fatalf("%s risk=%q", name, m.Risk)
		}
		if len(m.Parameters) == 0 || m.Description == "" {
			t.Fatalf("%s incomplete meta", name)
		}
	}
}

func TestArgHelpers(t *testing.T) {
	args := map[string]any{"q": " Acme ", "limit": float64(3), "partner_id": float64(9)}
	if argString(args, "q") != "Acme" {
		t.Fatal(argString(args, "q"))
	}
	if argInt64(args, "partner_id") != 9 {
		t.Fatal(argInt64(args, "partner_id"))
	}
	if argLimit(args, 10, 25) != 3 {
		t.Fatal(argLimit(args, 10, 25))
	}
	if argLimit(map[string]any{"limit": float64(100)}, 10, 25) != 25 {
		t.Fatal("cap")
	}
}
