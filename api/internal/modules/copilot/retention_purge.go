package copilot

import (
	"context"
	"log"
	"net/http"
	"os"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

type purgeResult struct {
	TenantsProcessed int `json:"tenants_processed"`
	MessagesDeleted  int `json:"messages_deleted"`
	RunsDeleted      int `json:"runs_deleted"`
	DraftsDeleted    int `json:"drafts_deleted"`
}

// postPurgeOldData deletes chats/runs/decided drafts older than each tenant's retention_days.
// Does NOT delete copilot_action_audits (approve/deny trail stays under normal audit rules).
func postPurgeOldData(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		secret := strings.TrimSpace(os.Getenv("PLATFORM_JOB_SECRET"))
		if secret == "" {
			response.Err(w, http.StatusServiceUnavailable, "Platform job secret not configured.", "ERR_UNAVAILABLE")
			return
		}
		if strings.TrimSpace(r.Header.Get("X-Platform-Job-Secret")) != secret {
			response.Err(w, http.StatusUnauthorized, "Invalid job secret.", "ERR_UNAUTHORIZED")
			return
		}
		result, err := purgeCopilotData(r.Context(), pool)
		if err != nil {
			log.Printf("copilot retention purge: %v", err)
			response.Err(w, http.StatusInternalServerError, "Baiko retention purge failed.", "ERR_INTERNAL")
			return
		}
		response.OK(w, result, "Purged.")
	}
}

func purgeCopilotData(ctx context.Context, pool *pgxpool.Pool) (purgeResult, error) {
	var out purgeResult
	rows, err := pool.Query(ctx, `select id from public.tenants`)
	if err != nil {
		return out, err
	}
	defer rows.Close()
	var tenantIDs []int64
	for rows.Next() {
		var id int64
		if rows.Scan(&id) != nil {
			continue
		}
		tenantIDs = append(tenantIDs, id)
	}
	if err := rows.Err(); err != nil {
		return out, err
	}

	for _, tid := range tenantIDs {
		out.TenantsProcessed++
		s := LoadSettings(ctx, pool, tid)
		days := s.RetentionDays
		if days < 30 {
			days = 180
		}

		ct, err := pool.Exec(ctx, `
			delete from public.copilot_messages
			where tenant_id = $1 and created_at < now() - make_interval(days => $2)`, tid, days)
		if err != nil {
			return out, err
		}
		out.MessagesDeleted += int(ct.RowsAffected())

		ct, err = pool.Exec(ctx, `
			delete from public.copilot_runs
			where tenant_id = $1 and created_at < now() - make_interval(days => $2)`, tid, days)
		if err != nil {
			return out, err
		}
		out.RunsDeleted += int(ct.RowsAffected())

		ct, err = pool.Exec(ctx, `
			delete from public.copilot_action_drafts
			where tenant_id = $1
			  and status <> 'pending'
			  and coalesce(decided_at, created_at) < now() - make_interval(days => $2)`, tid, days)
		if err != nil {
			return out, err
		}
		out.DraftsDeleted += int(ct.RowsAffected())
	}
	return out, nil
}
