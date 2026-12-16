package copilot

import (
	"os"
	"strconv"
	"strings"
)

// Rough COST-PLAN defaults (USD per 1M tokens). Re-check before launch (D5).
const (
	defaultUSDPer1MInput  = 0.40
	defaultUSDPer1MOutput = 1.20
	defaultUSDToPHP       = 58.0
)

func usdToPHP() float64 {
	raw := strings.TrimSpace(os.Getenv("BAIKO_USD_PHP_RATE"))
	if raw == "" {
		return defaultUSDToPHP
	}
	v, err := strconv.ParseFloat(raw, 64)
	if err != nil || v <= 0 {
		return defaultUSDToPHP
	}
	return v
}

// EstimateTokenCostPHP estimates peso cost from token counts for budget checks.
func EstimateTokenCostPHP(promptTokens, completionTokens int) float64 {
	usd := (float64(promptTokens)/1e6)*defaultUSDPer1MInput + (float64(completionTokens)/1e6)*defaultUSDPer1MOutput
	return usd * usdToPHP()
}
