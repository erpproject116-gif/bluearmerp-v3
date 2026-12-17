package quotation

import (
	"os"
	"strings"
	"testing"
)

func TestWave3TaxSetupWriteRoutesHavePermissionChecks(t *testing.T) {
	checks := map[string][]string{
		"currencies.go": {
			`RequirePermission("quotation.currencies", auth.AccessWrite)).Post("/currencies"`,
			`RequirePermission("quotation.currencies", auth.AccessWrite)).Delete("/currencies/{id}"`,
		},
		"tax_types.go": {
			`RequirePermission("quotation.tax_types", auth.AccessWrite)).Post("/tax-types"`,
			`RequirePermission("quotation.tax_types", auth.AccessWrite)).Patch("/tax-types/{id}"`,
			`RequirePermission("quotation.tax_types", auth.AccessWrite)).Delete("/tax-types/{id}"`,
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
