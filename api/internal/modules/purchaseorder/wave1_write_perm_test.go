package purchaseorder

import (
	"os"
	"strings"
	"testing"
)

func TestWave1PurchaseOrderWriteRoutesHavePermissionChecks(t *testing.T) {
	src, err := os.ReadFile("purchase_orders.go")
	if err != nil {
		t.Fatal(err)
	}
	body := string(src)
	needles := []string{
		`RequirePermission("purchase_order.purchase_orders_new", auth.AccessWrite)).Post("/purchase-orders"`,
		`RequirePermission("purchase_order.purchase_orders_new", auth.AccessWrite)).Post("/purchase-orders/from-purchase-request/{prId}"`,
		`RequirePermission("purchase_order.purchase_orders", auth.AccessWrite)).Patch("/purchase-orders/{id}"`,
		`RequirePermission("purchase_order.purchase_orders", auth.AccessWrite)).Delete("/purchase-orders/{id}"`,
		`RequireSubmit("purchase_order.purchase_orders_confirm")).Patch("/purchase-orders/{id}/confirm"`,
		`branchiso.AssertCommercialLocationAccess`,
	}
	for _, n := range needles {
		if !strings.Contains(body, n) {
			t.Fatalf("purchase_orders.go missing write/branch guard: %s", n)
		}
	}
}
