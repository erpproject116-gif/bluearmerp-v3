package copilotruns

import (
	"context"
	"encoding/json"
	"log"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/aibudget"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

const (
	PromptVersion   = "baiko-p0-v1"
	GlossaryVersion = "none"
	RegistryVersion = "step2-min"
)

// Step is one tool invocation stored on copilot_run_steps.
type Step struct {
	ToolName   string
	OK         bool
	Denied     bool
	Error      string
	Rows       int
	LatencyMs  int
	ArgsMasked json.RawMessage
}

// RecordInput describes one answer path (ask, greeting, compose).
type RecordInput struct {
	TenantID  int64
	UserID    int64
	SessionID *int64
	Mode      string
	Status    string
	Model     string
	Masking   string
	Usage     llm.Usage
	LatencyMs int
	Steps     []Step
}

// Record inserts one copilot_runs row and optional steps. Failures are logged; returns 0 on error.
func Record(ctx context.Context, pool *pgxpool.Pool, in RecordInput) int64 {
	if pool == nil || in.TenantID <= 0 || in.UserID <= 0 {
		return 0
	}
	mode := in.Mode
	if mode == "" {
		mode = "ops"
	}
	status := in.Status
	if status == "" {
		status = "ok"
	}
	php := aibudget.EstimateTokenCostPHP(in.Model, in.Usage.PromptTokens, in.Usage.CompletionTokens)
	var runID int64
	err := pool.QueryRow(ctx, `
		insert into public.copilot_runs (
		  tenant_id, user_id, session_id, mode, status,
		  prompt_version, glossary_version, registry_version, model, steps,
		  prompt_tokens, completion_tokens, latency_ms, masking_level, est_cost_php
		) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
		returning id`,
		in.TenantID, in.UserID, in.SessionID, mode, status,
		PromptVersion, GlossaryVersion, RegistryVersion, in.Model, len(in.Steps),
		in.Usage.PromptTokens, in.Usage.CompletionTokens, in.LatencyMs, in.Masking, php,
	).Scan(&runID)
	if err != nil {
		log.Printf("copilotruns insert: %v", err)
		return 0
	}
	for i, st := range in.Steps {
		args := st.ArgsMasked
		if len(args) == 0 {
			args = []byte(`{}`)
		}
		var errPtr *string
		if st.Error != "" {
			errPtr = &st.Error
		}
		_, err := pool.Exec(ctx, `
			insert into public.copilot_run_steps (
			  run_id, tenant_id, seq, kind, tool_name, args_masked, ok, denied, error, rows, latency_ms
			) values ($1,$2,$3,'tool',$4,$5::jsonb,$6,$7,$8,$9,$10)`,
			runID, in.TenantID, i+1, st.ToolName, string(args), st.OK, st.Denied, errPtr, st.Rows, st.LatencyMs,
		)
		if err != nil {
			log.Printf("copilotruns step insert: %v", err)
		}
	}
	return runID
}