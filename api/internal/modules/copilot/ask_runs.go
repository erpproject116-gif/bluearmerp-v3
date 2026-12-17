package copilot

import (
	"context"
	"encoding/json"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/copilotruns"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

// askRunUsage is returned to clients (JSON + SSE) for QA; not shown in normal chat UI.
type askRunUsage struct {
	PromptTokens     int     `json:"prompt_tokens"`
	CompletionTokens int     `json:"completion_tokens"`
	LatencyMs        int     `json:"latency_ms"`
	EstCostPHP       float64 `json:"est_cost_php,omitempty"`
}

func runStatusForRecord(runMode string, res askResult) string {
	if runMode == "greeting" {
		return "fixed"
	}
	if !res.UsedAI && res.Model == "" {
		if runMode == "action" {
			return "keyword"
		}
		return "fixed"
	}
	if res.Model == "" {
		return "keyword"
	}
	return "ok"
}

func stepsFromTools(tools []toolResult) []copilotruns.Step {
	out := make([]copilotruns.Step, 0, len(tools))
	for _, tr := range tools {
		if tr.Name == "" {
			continue
		}
		out = append(out, copilotruns.Step{
			ToolName:   tr.Name,
			OK:         tr.OK,
			Denied:     tr.Denied,
			Error:      tr.Error,
			ArgsMasked: json.RawMessage(`{}`),
		})
	}
	return out
}

func attachAskRunRecord(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, runMode string, res askResult, started time.Time, maskLevel string) askResult {
	latency := int(time.Since(started).Milliseconds())
	if latency < 0 {
		latency = 0
	}
	mode := runMode
	if mode == "" {
		mode = res.Mode
	}
	usage := res.tokenUsage
	runID := copilotruns.Record(ctx, pool, copilotruns.RecordInput{
		TenantID:  tu.TenantID,
		UserID:    tu.AppUserID,
		SessionID: res.SessionID,
		Mode:      mode,
		Status:    runStatusForRecord(runMode, res),
		Model:     res.Model,
		Masking:   maskLevel,
		Usage:     usage,
		LatencyMs: latency,
		Steps:     stepsFromTools(res.Tools),
	})
	if runID > 0 {
		res.RunID = &runID
		if res.ActionDraft != nil && res.ActionDraft.DraftID != "" {
			attachRunIDToDraft(ctx, pool, res.ActionDraft.DraftID, runID)
		}
		maybeEmitBudgetAlerts(ctx, pool, tu.TenantID)
	}
	cost := EstimateTokenCostPHP(res.Model, usage.PromptTokens, usage.CompletionTokens)
	res.Usage = &askRunUsage{
		PromptTokens:     usage.PromptTokens,
		CompletionTokens: usage.CompletionTokens,
		LatencyMs:        latency,
		EstCostPHP:       cost,
	}
	return res
}

func usageMapFromResult(res askResult) map[string]any {
	m := map[string]any{"status": "ok"}
	if res.Clarify != nil {
		m["status"] = "clarify"
	}
	if res.Usage != nil {
		m["prompt_tokens"] = res.Usage.PromptTokens
		m["completion_tokens"] = res.Usage.CompletionTokens
		m["latency_ms"] = res.Usage.LatencyMs
		if res.Usage.EstCostPHP > 0 {
			m["est_cost_php"] = res.Usage.EstCostPHP
		}
	}
	if res.RunID != nil && *res.RunID > 0 {
		m["run_id"] = *res.RunID
	}
	if res.Model != "" {
		m["model"] = res.Model
	}
	return m
}

// setTokenUsage helpers keep llm.Usage on the result for run recording.
func withTokenUsage(res askResult, u llm.Usage) askResult {
	res.tokenUsage = u
	return res
}