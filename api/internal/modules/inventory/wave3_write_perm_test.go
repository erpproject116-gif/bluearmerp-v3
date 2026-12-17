package inventory

import (
	"os"
	"strings"
	"testing"
)

func TestWave3SetupAndAfterSalesWriteRoutesHavePermissionChecks(t *testing.T) {
	checks := map[string][]string{
		"locations.go": {
			`RequirePermission("inventory.locations", auth.AccessWrite)).Post("/locations"`,
			`RequirePermission("inventory.locations", auth.AccessWrite)).Delete("/locations/{id}"`,
		},
		"departments.go": {
			`RequirePermission("inventory.departments", auth.AccessWrite)).Post("/departments"`,
		},
		"projects.go": {
			`RequirePermission("inventory.projects", auth.AccessWrite)).Post("/projects"`,
		},
		"repair_registrations.go": {
			`RequirePermission("after_sales.register_repair_new", auth.AccessWrite)).Post("/repair-registrations"`,
			`RequirePermission("after_sales.register_repair", auth.AccessWrite)).Patch("/repair-registrations/{id}"`,
		},
		"repair_orders.go": {
			`RequirePermission("after_sales.repair_orders_new", auth.AccessWrite)).Post("/repair-orders"`,
			`RequirePermission("after_sales.repair_orders_status", auth.AccessWrite)).Patch("/repair-orders/{id}/progress-status"`,
			`RequirePermission("after_sales.repair_orders", auth.AccessWrite)).Delete("/repair-orders/{id}"`,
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
