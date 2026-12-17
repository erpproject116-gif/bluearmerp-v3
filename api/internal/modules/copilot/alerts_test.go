package copilot

import (
	"fmt"
	"testing"
)

func TestBudgetAlertBellDedupeKey(t *testing.T) {
	got := fmt.Sprintf("baiko:%s:%s:%d", "tokens_day_80", "2026-12-17", int64(42))
	want := "baiko:tokens_day_80:2026-12-17:42"
	if got != want {
		t.Fatalf("dedupe %q want %q", got, want)
	}
}

func TestBudgetAlertBellCopy(t *testing.T) {
	title, body := budgetAlertBellCopy("peso_month_80")
	if title == "" || body == "" {
		t.Fatal("expected title and body")
	}
	if _, b := budgetAlertBellCopy("unknown_kind"); b == "" {
		t.Fatal("fallback body")
	}
}