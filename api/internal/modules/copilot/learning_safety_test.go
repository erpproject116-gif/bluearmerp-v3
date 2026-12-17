package copilot

import (
	"os"
	"strings"
	"testing"
)

// Learning paths must not write budget/limit/safety settings (STOP P2).
func TestLearningCodeHasNoSettingsWritePath(t *testing.T) {
	files := []string{"feedback.go", "memory_items.go", "versions.go", "briefing.go"}
	forbidden := []string{
		"daily_token_budget", "monthly_peso_budget", "daily_voice_seconds",
		"InvalidateSettingsCache", "copilot_settings",
	}
	for _, name := range files {
		b, err := os.ReadFile(name)
		if err != nil {
			t.Fatalf("read %s: %v", name, err)
		}
		src := string(b)
		for _, needle := range forbidden {
			if strings.Contains(src, needle) {
				t.Fatalf("%s must not touch %q (learning never changes budgets/limits)", name, needle)
			}
		}
	}
}

func TestCompanyGlossaryNeverUsesOtherTenant(t *testing.T) {
	src, err := os.ReadFile("versions.go")
	if err != nil {
		t.Fatal(err)
	}
	s := string(src)
	if !strings.Contains(s, "tenant_id = $1") {
		t.Fatal("CompanyGlossaryBlock must filter by tenant_id")
	}
	if strings.Contains(s, "or tenant_id <>") || strings.Contains(s, "tenant_id != $1") {
		t.Fatal("glossary query must not select other tenants")
	}
}

func TestMemorySecretFilter(t *testing.T) {
	if !memoryLooksSecret("my password is hunter2") {
		t.Fatal("expected password detect")
	}
	if memoryLooksSecret("default branch is Makati") {
		t.Fatal("normal note should pass")
	}
}

func TestEvalLiveBudgetSeparateConstant(t *testing.T) {
	if LiveEvalTokenBudget <= 0 || LiveEvalTokenBudget >= DefaultDailyTokenBudget {
		t.Fatalf("live eval budget should be a separate smaller pool, got %d", LiveEvalTokenBudget)
	}
}
