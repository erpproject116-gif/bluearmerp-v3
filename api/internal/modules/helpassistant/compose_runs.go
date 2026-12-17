package helpassistant

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/copilotruns"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

type composeRunUsage struct {
	PromptTokens     int     `json:"prompt_tokens"`
	CompletionTokens int     `json:"completion_tokens"`
	LatencyMs        int     `json:"latency_ms"`
	EstCostPHP       float64 `json:"est_cost_php,omitempty"`
}

func recordComposeRun(ctx context.Context, pool *pgxpool.Pool, tenantID, userID int64, sessionID *int64, model string, usedAI bool, usage llm.Usage, started time.Time) (*int64, *composeRunUsage) {
	if pool == nil || tenantID <= 0 || userID <= 0 {
		return nil, nil
	}
	latency := int(time.Since(started).Milliseconds())
	if latency < 0 {
		latency = 0
	}
	status := "ok"
	if !usedAI || model == "" {
		status = "fixed"
	}
	runID := copilotruns.Record(ctx, pool, copilotruns.RecordInput{
		TenantID: tenantID, UserID: userID, SessionID: sessionID,
		Mode: "compose", Status: status, Model: model, Masking: "contacts",
		Usage: usage, LatencyMs: latency,
	})
	if runID <= 0 {
		return nil, &composeRunUsage{LatencyMs: latency}
	}
	id := runID
	return &id, &composeRunUsage{
		PromptTokens:     usage.PromptTokens,
		CompletionTokens: usage.CompletionTokens,
		LatencyMs:        latency,
	}
}