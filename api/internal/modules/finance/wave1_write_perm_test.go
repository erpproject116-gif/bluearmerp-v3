package finance

import (
	"os"
	"strings"
	"testing"
)

func TestWave1SupplierInvoiceWriteRoutesHavePermissionChecks(t *testing.T) {
	src, err := os.ReadFile("supplier_invoices.go")
	if err != nil {
		t.Fatal(err)
	}
	body := string(src)
	needles := []string{
		`RequirePermission("purchases.purchases_new", auth.AccessWrite)).Post("/supplier-invoices"`,
		`RequirePermission("purchases.purchases", auth.AccessWrite)).Put("/supplier-invoices/{id}/invoice"`,
		`RequirePermission("purchases.purchases", auth.AccessWrite)).Patch("/supplier-invoices/{id}"`,
		`RequirePermission("purchases.purchases_status", auth.AccessWrite)).Patch("/supplier-invoices/{id}/progress-status"`,
		`RequirePermission("purchases.purchases", auth.AccessWrite)).Delete("/supplier-invoices/{id}"`,
		`branchiso.AssertCommercialLocationAccess`,
	}
	for _, n := range needles {
		if !strings.Contains(body, n) {
			t.Fatalf("supplier_invoices.go missing write/branch guard: %s", n)
		}
	}
}
