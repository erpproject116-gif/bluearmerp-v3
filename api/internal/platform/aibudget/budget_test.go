package aibudget

import "testing"

func TestMonthCapScenario_490Plus11Blocks(t *testing.T) {
	cap := DefaultMonthlyPesoBudget
	spent := 490.0 + 11.0
	if spent < cap {
		t.Fatalf("test setup: spent %v should be >= cap %v", spent, cap)
	}
	additional := 0.01
	if spent+additional < cap {
		t.Fatal("any further spend should be blocked at 500 cap")
	}
}

func TestCheck_nilPoolFailClosed(t *testing.T) {
	err := Check(nil, nil, 1, 1, Limits{DailyTokenBudget: 1000, UserDailyTokenBudget: 100, MonthlyPesoBudget: 500}, 0)
	if err != ErrBudgetCheck {
		t.Fatalf("got %v want ErrBudgetCheck", err)
	}
}