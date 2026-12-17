package copilot

import (
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/aibudget"
)

// EstimateTokenCostPHP estimates peso cost from token counts for the model used.
func EstimateTokenCostPHP(model string, promptTokens, completionTokens int) float64 {
	return aibudget.EstimateTokenCostPHP(model, promptTokens, completionTokens)
}

// EstimateVoiceCostPHP estimates peso cost for a voice clip.
func EstimateVoiceCostPHP(seconds int, model string) float64 {
	return aibudget.EstimateVoiceCostPHP(seconds, model)
}