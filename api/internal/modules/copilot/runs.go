package copilot

import (
	"context"
	"log"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/copilotruns"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

func attachRunIDToDraft(ctx context.Context, pool *pgxpool.Pool, draftID string, runID int64) {
	if pool == nil || draftID == "" || runID <= 0 {
		return
	}
	_, _ = pool.Exec(ctx, `update public.copilot_action_drafts set run_id = $2 where id = $1::uuid`, draftID, runID)
}

// recordAskRun is deprecated; ask paths use attachAskRunRecord. Kept for tests that assert timing helpers.
func recordAskRun(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, sessionID *int64, mode, model, masking string, usage llm.Usage, tools []toolResult, started time.Time) int64 {
	latency := int(time.Since(started).Milliseconds())
	status := "ok"
	if model == "" {
		status = "keyword"
	}
	runID := copilotruns.Record(ctx, pool, copilotruns.RecordInput{
		TenantID: tu.TenantID, UserID: tu.AppUserID, SessionID: sessionID,
		Mode: mode, Status: status, Model: model, Masking: masking,
		Usage: usage, LatencyMs: latency, Steps: stepsFromTools(tools),
	})
	if runID > 0 {
		maybeEmitBudgetAlerts(ctx, pool, tu.TenantID)
	}
	return runID
}

// insertCopilotRun records one run (legacy name). Prefer copilotruns.Record from new paths.
func insertCopilotRun(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, sessionID *int64, mode, status, model, masking string, usage llm.Usage, latencyMs int, steps int) (runID int64) {
	runID = copilotruns.Record(ctx, pool, copilotruns.RecordInput{
		TenantID: tu.TenantID, UserID: tu.AppUserID, SessionID: sessionID,
		Mode: mode, Status: status, Model: model, Masking: masking,
		Usage: usage, LatencyMs: latencyMs,
	})
	if runID > 0 {
		maybeEmitBudgetAlerts(ctx, pool, tu.TenantID)
	}
	if runID == 0 && pool != nil && tu.TenantID > 0 {
		log.Printf("copilot run insert failed")
	}
	_ = steps
	return runID
}