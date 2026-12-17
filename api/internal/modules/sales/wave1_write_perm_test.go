package sales

import (
	"os"
	"strings"
	"testing"
)

func TestWave1SalesWriteRoutesHavePermissionChecks(t *testing.T) {
	checks := map[string][]string{
		"sales.go": {
			`RequirePermission("sales.sales_price_batch", auth.AccessWrite)).Patch("/price-batch/lines"`,
			`RequirePermission("sales.sales_new", auth.AccessWrite)).Post("/"`,
			`RequirePermission("sales.sales_status", auth.AccessWrite)).Patch("/{id}/progress-status"`,
			`RequirePermission("sales.sales_status", auth.AccessWrite)).Patch("/{id}/invoicing-status"`,
			`RequirePermission("sales.sales", auth.AccessWrite)).Put("/{id}/invoice"`,
			`RequirePermission("sales.sales", auth.AccessWrite)).Patch("/{id}"`,
			`RequirePermission("sales.sales", auth.AccessWrite)).Delete("/{id}"`,
			`branchiso.AssertCommercialLocationAccess`,
		},
		"sales_holds.go": {
			`RequirePermission("sales.sales_new", auth.AccessWrite)).Put("/holds/{slot}"`,
			`RequirePermission("sales.sales_new", auth.AccessWrite)).Delete("/holds/{slot}"`,
		},
		"collective_invoices.go": {
			`RequirePermission("sales.collective_invoice_list", auth.AccessWrite)).Post("/collective-invoices"`,
			`RequirePermission("sales.collective_invoice_list", auth.AccessWrite)).Post("/collective-invoices/auto-batch"`,
			`RequirePermission("sales.collective_invoice_status", auth.AccessWrite)).Patch("/collective-invoices/{id}/receivable-no"`,
			`RequirePermission("sales.collective_invoice_status", auth.AccessWrite)).Patch("/collective-invoices/{id}/status"`,
		},
		"collective_invoice_links.go": {
			`RequirePermission("sales.collective_invoice_list", auth.AccessWrite)).Post("/collective-invoices/{id}/link-sales"`,
			`RequirePermission("sales.collective_invoice_list", auth.AccessWrite)).Post("/collective-invoices/{id}/unlink-sales"`,
		},
	}
	for file, needles := range checks {
		src, err := os.ReadFile(file)
		if err != nil {
			t.Fatal(err)
		}
		body := string(src)
		for _, n := range needles {
			if !strings.Contains(body, n) {
				t.Fatalf("%s missing write guard: %s", file, n)
			}
		}
	}
}
