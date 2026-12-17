package salesorder

import (
	"os"
	"strings"
	"testing"
)

func TestWave1SalesOrderWriteRoutesHavePermissionChecks(t *testing.T) {
	src, err := os.ReadFile("sales_orders.go")
	if err != nil {
		t.Fatal(err)
	}
	body := string(src)
	needles := []string{
		`RequirePermission("sales_order.sales_orders_release", auth.AccessWrite)).Post("/sales-orders/releases"`,
		`RequirePermission("sales_order.sales_orders_new", auth.AccessWrite)).Post("/sales-orders"`,
		`RequirePermission("sales_order.sales_orders_status", auth.AccessWrite)).Patch("/sales-orders/{id}/progress-status"`,
		`RequirePermission("sales_order.sales_orders", auth.AccessWrite)).Patch("/sales-orders/{id}"`,
		`RequirePermission("sales_order.sales_orders", auth.AccessWrite)).Delete("/sales-orders/{id}"`,
		`branchiso.AssertCommercialLocationAccess`,
	}
	for _, n := range needles {
		if !strings.Contains(body, n) {
			t.Fatalf("sales_orders.go missing write/branch guard: %s", n)
		}
	}
}
