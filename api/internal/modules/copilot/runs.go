package copilot

import (
	"context"
	"encoding/json"
	"log"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

const (
	promptVersionDefault   = "baiko-p0-v1"
	glossaryVersionDefault = "none"
	registryVersionDefault = "step2-min"
)

// insertCopilotRun records one ask/compose run. Failures are logged only.
func insertCopilotRun(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, sessionID *int64, mode, status, model, masking string, usage llm.Usage, latencyMs int, steps int) (runID int64) {
	if pool == nil || tu.TenantID <= 0 {
		return 0
	}
	php := EstimateTokenCostPHP(model, usage.PromptTokens, usage.CompletionTokens)
	err := pool.QueryRow(ctx, `
		insert into public.copilot_runs (
		  tenant_id, user_id, session_id, mode, status,
		  prompt_version, glossary_version, registry_version, model, steps,
		  prompt_tokens, completion_tokens, latency_ms, masking_level, est_cost_php
		) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
		returning id`,
		tu.TenantID, tu.AppUserID, sessionID, mode, status,
		promptVersionDefault, glossaryVersionDefault, registryVersionDefault, model, steps,
		usage.PromptTokens, usage.CompletionTokens, latencyMs, masking, php,
	).Scan(&runID)
	if err != nil {
		log.Printf("copilot run insert: %v", err)
		return 0
	}
	maybeEmitBudgetAlerts(ctx, pool, tu.TenantID)
	return runID
}

func insertCopilotRunStep(ctx context.Context, pool *pgxpool.Pool, tenantID, runID int64, seq int, tr toolResult, latencyMs int) {
	if pool == nil || runID <= 0 {
		return
	}
	var argsJSON []byte
	if tr.Data != nil {
		argsJSON = []byte(`{}`)
	}
	_, err := pool.Exec(ctx, `
		insert into public.copilot_run_steps (
		  run_id, tenant_id, seq, kind, tool_name, args_masked, ok, denied, error, rows, latency_ms
		) values ($1,$2,$3,'tool',$4,$5::jsonb,$6,$7,$8,$9,$10)`,
		runID, tenantID, seq, tr.Name, string(argsJSON), tr.OK, tr.Denied, nullIfEmpty(tr.Error), 0, latencyMs,
	)
	if err != nil {
		log.Printf("copilot run step insert: %v", err)
	}
}

func nullIfEmpty(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}

func attachRunIDToDraft(ctx context.Context, pool *pgxpool.Pool, draftID string, runID int64) {
	if pool == nil || draftID == "" || runID <= 0 {
		return
	}
	_, _ = pool.Exec(ctx, `update public.copilot_action_drafts set run_id = $2 where id = $1::uuid`, draftID, runID)
}

// finalizeAskWithRun wraps finalizeAskResult timing; call from postAsk paths when UsedAI.
func recordAskRun(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, sessionID *int64, mode, model, masking string, usage llm.Usage, tools []toolResult, started time.Time) int64 {
	latency := int(time.Since(started).Milliseconds())
	status := "ok"
	if model == "" {
		status = "keyword"
	}
	runID := insertCopilotRun(ctx, pool, tu, sessionID, mode, status, model, masking, usage, latency, len(tools))
	for i, tr := range tools {
		insertCopilotRunStep(ctx, pool, tu.TenantID, runID, i+1, tr, 0)
	}
	return runID
}

func marshalMaskedArgs(args map[string]any) json.RawMessage {
	b, _ := json.Marshal(args)
	masked := MaskText("contacts", string(b))
	return json.RawMessage(masked)
}
