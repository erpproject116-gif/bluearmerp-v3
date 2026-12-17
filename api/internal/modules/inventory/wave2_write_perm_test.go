package inventory

import (
	"os"
	"strings"
	"testing"
)

func TestWave2InventoryWriteRoutesHavePermissionChecks(t *testing.T) {
	checks := map[string][]string{
		"partners.go": {
			`RequirePermission("inventory.partners", auth.AccessWrite)).Post("/partners"`,
			`RequirePermission("inventory.partners", auth.AccessWrite)).Patch("/partners/{id}"`,
			`RequirePermission("inventory.partners", auth.AccessWrite)).Delete("/partners/{id}"`,
		},
		"items.go": {
			`RequirePermission("inventory.items", auth.AccessWrite)).Post("/items"`,
			`RequirePermission("inventory.items_bulk_edit", auth.AccessWrite)).Post("/items/actions/bulk-tracking"`,
			`RequirePermission("inventory.items", auth.AccessWrite)).Patch("/items/{id}"`,
			`RequirePermission("inventory.items", auth.AccessWrite)).Delete("/items/{id}"`,
		},
		"item_images.go": {
			`RequirePermission("inventory.items", auth.AccessWrite)).Post("/items/{id}/image"`,
		},
		"stock_movements.go": {
			`RequirePermission("inventory.stock_movements", auth.AccessWrite)).Post("/stock-adjustments"`,
		},
		"stock_adjustment_approval.go": {
			`RequirePermission("inventory.stock_movements", auth.AccessWrite)).Post("/stock-adjustments/draft"`,
			`branchiso.AssertCommercialLocationAccess`,
		},
		"serial.go": {
			`RequirePermission("inventory.serial_movements", auth.AccessWrite)).Post("/serial-units/transfer"`,
			`RequirePermission("inventory.serial_receive", auth.AccessWrite)).Post("/serial-units/register"`,
			`RequirePermission("inventory.serial_adjustment", auth.AccessWrite)).Post("/serial-units/adjustments"`,
			`RequirePermission("inventory.serial_registry", auth.AccessWrite)).Patch("/serial-units/{id}"`,
			`RequirePermission("inventory.serial_receive", auth.AccessWrite)).Post("/lot-batches/register"`,
		},
		"containers.go": {
			`RequirePermission("inventory.containers", auth.AccessWrite)).Post("/containers"`,
			`RequirePermission("inventory.containers", auth.AccessWrite)).Patch("/containers/{id}"`,
		},
		"pack_sessions.go": {
			`RequirePermission("inventory.pack_station", auth.AccessWrite)).Post("/pack-sessions"`,
			`RequirePermission("inventory.pack_station", auth.AccessWrite)).Post("/pack-sessions/{id}/complete"`,
		},
		"product_bundles.go": {
			`RequirePermission("inventory.items", auth.AccessWrite)).Post("/product-bundles"`,
			`RequirePermission("inventory.items", auth.AccessWrite)).Delete("/product-bundles/{id}"`,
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
