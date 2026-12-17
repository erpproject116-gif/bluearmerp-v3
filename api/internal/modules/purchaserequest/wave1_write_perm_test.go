package purchaserequest

import (
	"os"
	"strings"
	"testing"
)

func TestWave1PurchaseRequestWriteRoutesHavePermissionChecks(t *testing.T) {
	src, err := os.ReadFile("purchase_requests.go")
	if err != nil {
		t.Fatal(err)
	}
	body := string(src)
	needles := []string{
		`RequirePermission("purchase_request.purchase_requests_new", auth.AccessWrite)).Post("/purchase-requests"`,
		`RequirePermission("purchase_request.purchase_requests_new", auth.AccessWrite)).Post("/purchase-requests/from-sales-order/{soId}"`,
		`RequirePermission("purchase_request.purchase_requests_status", auth.AccessWrite)).Patch("/purchase-requests/{id}/progress-status"`,
		`RequirePermission("purchase_request.purchase_requests_status", auth.AccessWrite)).Patch("/purchase-requests/{id}/send-status"`,
		`RequirePermission("purchase_request.purchase_requests", auth.AccessWrite)).Patch("/purchase-requests/{id}"`,
		`RequirePermission("purchase_request.purchase_requests", auth.AccessWrite)).Delete("/purchase-requests/{id}"`,
		`branchiso.AssertCommercialLocationAccess`,
	}
	for _, n := range needles {
		if !strings.Contains(body, n) {
			t.Fatalf("purchase_requests.go missing write/branch guard: %s", n)
		}
	}
}
