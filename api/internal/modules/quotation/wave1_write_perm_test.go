package quotation

import (
	"os"
	"strings"
	"testing"
)

func TestWave1QuotationWriteRoutesHavePermissionChecks(t *testing.T) {
	src, err := os.ReadFile("quotations.go")
	if err != nil {
		t.Fatal(err)
	}
	body := string(src)
	needles := []string{
		`RequirePermission("quotation.quotations_new", auth.AccessWrite)).Post("/quotations"`,
		`RequirePermission("quotation.quotations_status", auth.AccessWrite)).Patch("/quotations/{id}/progress-status"`,
		`RequirePermission("quotation.quotations", auth.AccessWrite)).Patch("/quotations/{id}"`,
		`RequirePermission("quotation.quotations", auth.AccessWrite)).Delete("/quotations/{id}"`,
		`branchiso.AssertCommercialLocationAccess`,
	}
	for _, n := range needles {
		if !strings.Contains(body, n) {
			t.Fatalf("quotations.go missing write/branch guard: %s", n)
		}
	}
}
