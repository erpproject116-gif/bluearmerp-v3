package aibudget

import "testing"

func TestValidateStoredLimits_rejectsZero(t *testing.T) {
	errs := ValidateStoredLimits(0, 100_000, 500, 1800, 300)
	if errs["daily_token_budget"] == "" {
		t.Fatal("expected daily_token_budget error for 0")
	}
}

func TestValidateStoredLimits_rejectsNegative(t *testing.T) {
	errs := ValidateStoredLimits(-1, 100_000, 500, 1800, 300)
	if errs["daily_token_budget"] == "" {
		t.Fatal("expected error for -1")
	}
}

func TestValidateStoredLimits_userAboveCompany(t *testing.T) {
	errs := ValidateStoredLimits(100_000, 200_000, 500, 1800, 300)
	if errs["user_daily_token_budget"] == "" {
		t.Fatal("expected user above company error")
	}
}

func TestEffectiveInt64_zeroIsDefault(t *testing.T) {
	z := int64(0)
	if effectiveInt64(&z, DefaultDailyTokenBudget) != DefaultDailyTokenBudget {
		t.Fatal("0 should map to default")
	}
}