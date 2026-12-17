package aibudget

import (
	"testing"
)

func TestUSDToPHP_default64_05(t *testing.T) {
	t.Setenv("BAIKO_USD_PHP_RATE", "")
	if got := USDToPHP(); got != defaultUSDToPHP {
		t.Fatalf("default rate: got %v want %v", got, defaultUSDToPHP)
	}
}

func TestUSDToPHP_badEnvFallsBack(t *testing.T) {
	t.Setenv("BAIKO_USD_PHP_RATE", "nope")
	if got := USDToPHP(); got != defaultUSDToPHP {
		t.Fatalf("bad env: got %v want %v", got, defaultUSDToPHP)
	}
	t.Setenv("BAIKO_USD_PHP_RATE", "-1")
	if got := USDToPHP(); got != defaultUSDToPHP {
		t.Fatalf("negative: got %v want %v", got, defaultUSDToPHP)
	}
}

func TestEstimateTokenCostPHP_flashCheaperThanPlus(t *testing.T) {
	t.Setenv("BAIKO_USD_PHP_RATE", "64.05")
	flash := EstimateTokenCostPHP("qwen-flash", 1_000_000, 1_000_000)
	plus := EstimateTokenCostPHP("qwen-plus", 1_000_000, 1_000_000)
	if !(flash < plus) {
		t.Fatalf("flash %v should be < plus %v", flash, plus)
	}
}

func TestEstimateTokenCostPHP_unknownUsesMaxRate(t *testing.T) {
	t.Setenv("BAIKO_USD_PHP_RATE", "64.05")
	unknown := EstimateTokenCostPHP("some-future-model", 10_000, 10_000)
	maxRates := maxTokenRates()
	wantUSD := (float64(10_000)/1e6)*maxRates.usdInPer1M + (float64(10_000)/1e6)*maxRates.usdOutPer1M
	want := wantUSD * defaultUSDToPHP
	if unknown != want {
		t.Fatalf("unknown model cost: got %v want %v", unknown, want)
	}
	if unknown == 0 {
		t.Fatal("unknown model must never price at zero")
	}
}