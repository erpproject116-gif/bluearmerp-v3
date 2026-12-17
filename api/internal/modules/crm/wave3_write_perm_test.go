package crm

import (
	"os"
	"strings"
	"testing"
)

func TestWave3CrmWriteRoutesHavePermissionChecks(t *testing.T) {
	checks := map[string][]string{
		"leads.go": {
			`RequirePermission("crm.leads", auth.AccessWrite)).Post("/leads"`,
			`RequirePermission("crm.leads", auth.AccessWrite)).Patch("/leads/{id}"`,
			`RequirePermission("crm.leads", auth.AccessWrite)).Post("/leads/{id}/convert-to-quotation"`,
			`HasPermission("quotation.quotations_new", auth.AccessWrite)`,
			`RequirePermission("crm.opportunities", auth.AccessWrite)).Post("/opportunities"`,
		},
		"follow_up_tasks.go": {
			`RequirePermission("crm.follow_up_tasks", auth.AccessWrite)).Post("/follow-up-tasks"`,
			`RequirePermission("crm.follow_up_tasks", auth.AccessWrite)).Patch("/follow-up-tasks/{id}"`,
		},
		"warranty_assets.go": {
			`RequirePermission("crm.warranty_assets", auth.AccessWrite)).Patch("/warranty-assets/{id}"`,
			`RequirePermission("crm.warranty_assets", auth.AccessWrite)).Patch("/warranty-assets/bulk"`,
		},
		"routes.go": {
			`RequireManageCrmRules).Patch("/{id}"`,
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
