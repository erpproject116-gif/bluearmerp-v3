package aibudget

import (
	"os"
	"strconv"
	"strings"
)

// Singapore list prices checked 16 Dec 2026 (USD per 1M tokens unless noted).
const (
	defaultUSDToPHP = 64.05

	usdQwenFlashInPer1M  = 0.05
	usdQwenFlashOutPer1M = 0.40

	usdQwenPlusInPer1M       = 0.40
	usdQwenPlusOutPer1M      = 1.20
	usdQwenPlusOutThinking1M = 4.00

	usdASRQwen3FlashPerSecond = 0.000035
)

// USDToPHP reads BAIKO_USD_PHP_RATE; invalid or missing → defaultUSDToPHP.
func USDToPHP() float64 {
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

type tokenRates struct {
	usdInPer1M  float64
	usdOutPer1M float64
}

var knownTokenModels = map[string]tokenRates{
	"qwen-flash":       {usdQwenFlashInPer1M, usdQwenFlashOutPer1M},
	"qwen-plus":        {usdQwenPlusInPer1M, usdQwenPlusOutPer1M},
	"qwen-plus-latest": {usdQwenPlusInPer1M, usdQwenPlusOutPer1M},
}

func maxTokenRates() tokenRates {
	maxIn := usdQwenFlashInPer1M
	maxOut := usdQwenFlashOutPer1M
	for _, r := range knownTokenModels {
		if r.usdInPer1M > maxIn {
			maxIn = r.usdInPer1M
		}
		if r.usdOutPer1M > maxOut {
			maxOut = r.usdOutPer1M
		}
	}
	if usdQwenPlusOutThinking1M > maxOut {
		maxOut = usdQwenPlusOutThinking1M
	}
	return tokenRates{usdInPer1M: maxIn, usdOutPer1M: maxOut}
}

func normalizeModel(model string) string {
	return strings.ToLower(strings.TrimSpace(model))
}

func tokenRatesForModel(model string) tokenRates {
	m := normalizeModel(model)
	if m == "" {
		return maxTokenRates()
	}
	if r, ok := knownTokenModels[m]; ok {
		return r
	}
	// Partial match (provider prefixes).
	for key, r := range knownTokenModels {
		if strings.Contains(m, key) {
			return r
		}
	}
	return maxTokenRates()
}

// EstimateTokenCostPHP estimates peso cost from token counts for the model used.
func EstimateTokenCostPHP(model string, promptTokens, completionTokens int) float64 {
	r := tokenRatesForModel(model)
	usd := (float64(promptTokens)/1e6)*r.usdInPer1M + (float64(completionTokens)/1e6)*r.usdOutPer1M
	return usd * USDToPHP()
}

// EstimateVoiceCostPHP estimates peso cost for ASR seconds.
func EstimateVoiceCostPHP(seconds int, model string) float64 {
	if seconds <= 0 {
		return 0
	}
	m := normalizeModel(model)
	usdPerSec := usdASRQwen3FlashPerSecond
	if m != "" && !strings.Contains(m, "asr") && !strings.Contains(m, "qwen3-asr") {
		// Unknown ASR model: use the known ASR rate (only ASR price in table).
		usdPerSec = usdASRQwen3FlashPerSecond
	}
	return float64(seconds) * usdPerSec * USDToPHP()
}