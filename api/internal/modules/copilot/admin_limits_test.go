package copilot

import "testing"

func TestValidateAdminBudgetPatch_rejectsZero(t *testing.T) {
	cur := defaultSettings()
	errs := validateAdminBudgetPatch(map[string]any{
		"daily_token_budget": float64(0),
	}, cur)
	if errs["daily_token_budget"] == "" {
		t.Fatal("expected rejection for 0")
	}
}

func TestValidateAdminBudgetPatch_rejectsTooLarge(t *testing.T) {
	cur := defaultSettings()
	errs := validateAdminBudgetPatch(map[string]any{
		"daily_token_budget": float64(3_000_000),
	}, cur)
	if errs["daily_token_budget"] == "" {
		t.Fatal("expected rejection for too large")
	}
}

func TestValidateAdminBudgetPatch_userAboveCompany(t *testing.T) {
	cur := defaultSettings()
	errs := validateAdminBudgetPatch(map[string]any{
		"daily_token_budget":      float64(100_000),
		"user_daily_token_budget": float64(200_000),
	}, cur)
	if errs["user_daily_token_budget"] == "" {
		t.Fatal("expected user above company error")
	}
}