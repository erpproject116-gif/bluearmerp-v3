package copilot

import (
	"strings"
	"testing"
)

func TestParsePageContext(t *testing.T) {
	pc := ParsePageContext("/app/sales-order/sales-orders/981")
	if pc.DocType != "so" || pc.ID != 981 {
		t.Fatalf("so page: %+v", pc)
	}
	hint := PageContextHint(pc)
	if hint == "" || !strings.Contains(hint, "981") {
		t.Fatalf("hint=%q", hint)
	}
	empty := ParsePageContext("/app/dashboard")
	if empty.DocType != "" || PageContextHint(empty) != "" {
		t.Fatalf("dashboard should be empty: %+v", empty)
	}
}
