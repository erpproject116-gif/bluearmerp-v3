package finance

import (
	"os"
	"strings"
	"testing"
)

func TestWave3FinanceSetupWriteRoutesHavePermissionChecks(t *testing.T) {
	checks := map[string][]string{
		"accounts.go": {
			`RequirePermission("finance.journal_entries", auth.AccessWrite)).Post("/accounts"`,
			`RequirePermission("finance.journal_entries", auth.AccessWrite)).Patch("/accounts/{id}"`,
			`RequirePermission("finance.journal_entries", auth.AccessWrite)).Delete("/accounts/{id}"`,
		},
		"bank_accounts.go": {
			`RequirePermission("finance.bank_reconciliation", auth.AccessWrite)).Post("/bank-accounts"`,
			`RequirePermission("finance.bank_reconciliation", auth.AccessWrite)).Patch("/bank-accounts/{id}"`,
		},
		"bank_register.go": {
			`RequirePermission("finance.bank_reconciliation", auth.AccessWrite)).Post("/bank-transfers"`,
		},
		"bank_reconciliation.go": {
			`RequirePermission("finance.bank_reconciliation", auth.AccessWrite)).Post("/bank-reconciliation/match"`,
		},
		"fiscal_years.go": {
			`RequirePermission("finance.fiscal_years", auth.AccessWrite)).Post("/fiscal-years"`,
			`RequirePermission("finance.fiscal_years", auth.AccessWrite)).Post("/fiscal-years/{id}/close"`,
		},
		"fiscal_periods.go": {
			`RequirePermission("finance.fiscal_years", auth.AccessWrite)).Post("/fiscal-periods/{id}/close"`,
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
