package copilot

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Per-user Baiko ask/approve/voice rate limits (shared across API servers via Postgres).
const (
	copilotAskRPM     = 20
	copilotApproveRPM = 30
	copilotVoiceRPM   = 20
)

func rateLimitForKind(kind string) int {
	switch kind {
	case "approve":
		return copilotApproveRPM
	case "voice":
		return copilotVoiceRPM
	default:
		return copilotAskRPM
	}
}

// allowCopilotRate increments a fixed 1-minute window in Postgres. Fail closed on DB error.
func allowCopilotRate(ctx context.Context, pool *pgxpool.Pool, tenantID, userID int64, kind string) bool {
	if pool == nil || tenantID <= 0 || userID <= 0 {
		return false
	}
	limit := rateLimitForKind(kind)
	now := time.Now().UTC()
	windowStart := now.Truncate(time.Minute)

	var count int
	err := pool.QueryRow(ctx, `
		insert into public.copilot_rate_windows (tenant_id, user_id, kind, window_start, hit_count)
		values ($1, $2, $3, $4, 1)
		on conflict (tenant_id, user_id, kind, window_start) do update set
		  hit_count = public.copilot_rate_windows.hit_count + 1
		returning hit_count`,
		tenantID, userID, kind, windowStart).Scan(&count)
	if err != nil {
		// Table missing or DB error — fail closed (S1.8).
		return false
	}
	return count <= limit
}

// allowCopilotRateLegacy kept for tests that do not have a pool; always false (fail closed).
func allowCopilotRateLegacy(tenantID, userID int64, kind string) bool {
	_ = fmt.Sprintf("%s:%d:%d", kind, tenantID, userID)
	return false
}
