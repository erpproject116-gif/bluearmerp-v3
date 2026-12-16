package copilot

import (
	"context"
	"log"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

type purgeResult struct {
	TenantsProcessed int `json:"tenants_processed"`
	MessagesDeleted  int `json:"messages_deleted"`
	RunsDeleted      int `json:"runs_deleted"`
	DraftsDeleted    int `json:"drafts_deleted"`
	VoiceDeleted     int `json:"voice_deleted"`
	UserUsageDeleted int `json:"user_usage_deleted"`
}

// RegisterJobRoutes mounts the retention purge on the unauthenticated job router (D8).
func RegisterJobRoutes(r chi.Router, pool *pgxpool.Pool) {
	r.Post("/platform/jobs/copilot-purge", postPurgeOldData(pool))
}

// StartPurgeScheduler runs a daily ticker with a Postgres advisory lock so one instance wins (D8).
func StartPurgeScheduler(ctx context.Context, pool *pgxpool.Pool) {
	if pool == nil {
		return
	}
	go func() {
		// First run after a short delay so the server can finish boot.
		timer := time.NewTimer(2 * time.Minute)
		defer timer.Stop()
		var once sync.Once
		for {
			select {
			case <-ctx.Done():
				return
			case <-timer.C:
				once.Do(func() {})
				runScheduledPurge(ctx, pool)
				timer.Reset(24 * time.Hour)
			}
		}
	}()
}

func runScheduledPurge(ctx context.Context, pool *pgxpool.Pool) {
	const lockKey int64 = 1800642016 // advisory lock id for Baiko retention
	var got bool
	if err := pool.QueryRow(ctx, `select pg_try_advisory_lock($1)`, lockKey).Scan(&got); err != nil || !got {
		return
	}
	defer func() { _, _ = pool.Exec(context.Background(), `select pg_advisory_unlock($1)`, lockKey) }()
	if _, err := purgeCopilotData(ctx, pool); err != nil {
		log.Printf("copilot scheduled purge: %v", err)
	}
}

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

		ct, err = pool.Exec(ctx, `
			delete from public.copilot_voice_usage
			where tenant_id = $1 and created_at < now() - make_interval(days => $2)`, tid, days)
		if err != nil {
			return out, err
		}
		out.VoiceDeleted += int(ct.RowsAffected())

		ct, err = pool.Exec(ctx, `
			delete from public.copilot_usage_user_daily
			where tenant_id = $1 and usage_date < (current_date - $2::int)`, tid, days)
		if err != nil {
			// Table may not exist before migration 362.
			log.Printf("copilot purge user usage: %v", err)
		} else {
			out.UserUsageDeleted += int(ct.RowsAffected())
		}
	}
	return out, nil
}
