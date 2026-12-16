package reports

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/outbox"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

type tickSchedulesResult struct {
	SchedulesTicked int `json:"schedules_ticked"`
	EventsEnqueued  int `json:"events_enqueued"`
}

func manilaLoc() *time.Location {
	loc, err := time.LoadLocation("Asia/Manila")
	if err != nil {
		return time.FixedZone("Asia/Manila", 8*3600)
	}
	return loc
}

// RegisterJobRoutes exposes cron-style report schedule tick (secret-protected).
func RegisterJobRoutes(r chi.Router, pool *pgxpool.Pool) {
	r.Post("/reports/jobs/tick-schedules", tickSchedulesJob(pool))
}

// RegisterScheduleRoutes mounts authenticated schedule CRUD under /reports/schedules.
func RegisterScheduleRoutes(r chi.Router, pool *pgxpool.Pool) {
	r.Route("/reports/schedules", func(sr chi.Router) {
		sr.Get("/", listSchedules(pool))
		sr.Post("/", createSchedule(pool))
		sr.Patch("/{id}", patchSchedule(pool))
		sr.Delete("/{id}", deleteSchedule(pool))
	})
}

func tickSchedulesJob(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		secret := strings.TrimSpace(os.Getenv("REPORTS_JOB_SECRET"))
		if secret == "" {
			secret = strings.TrimSpace(os.Getenv("CRM_JOB_SECRET"))
		}
		if secret == "" {
			response.Err(w, http.StatusServiceUnavailable, "Report job secret not configured.", "ERR_UNAVAILABLE")
			return
		}
		if strings.TrimSpace(r.Header.Get("X-Reports-Job-Secret")) != secret &&
			strings.TrimSpace(r.Header.Get("X-CRM-Job-Secret")) != secret {
			response.Err(w, http.StatusUnauthorized, "Invalid job secret.", "ERR_UNAUTHORIZED")
			return
		}

		result, err := tickDueSchedules(r.Context(), pool)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Schedule tick failed.", "ERR_INTERNAL")
			return
		}
		_ = DrainOutbox(r.Context(), pool)
		response.OK(w, result, "Ticked.")
	}
}

func tickDueSchedules(ctx context.Context, pool *pgxpool.Pool) (tickSchedulesResult, error) {
	var result tickSchedulesResult
	rows, err := pool.Query(ctx, `
		select id, tenant_id, report_key, filters, frequency, schedule_time::text
		from public.report_schedules
		where is_active = true and next_run_at <= now()
		order by next_run_at
		limit 100
		for update skip locked`)
	if err != nil {
		return result, err
	}
	defer rows.Close()

	type dueSchedule struct {
		id           int64
		tenantID     int64
		reportKey    string
		filters      json.RawMessage
		frequency    string
		scheduleTime string
	}
	var due []dueSchedule
	for rows.Next() {
		var s dueSchedule
		if err := rows.Scan(&s.id, &s.tenantID, &s.reportKey, &s.filters, &s.frequency, &s.scheduleTime); err != nil {
			return result, err
		}
		due = append(due, s)
	}
	if err := rows.Err(); err != nil {
		return result, err
	}

	for _, s := range due {
		tx, err := pool.Begin(ctx)
		if err != nil {
			return result, err
		}
		payload := scheduledExportPayload{
			ScheduleID: s.id,
			ReportKey:  s.reportKey,
			Filters:    s.filters,
		}
		idemKey := fmt.Sprintf("report.scheduled_export:%d:%d", s.id, time.Now().UnixNano())
		if err := outbox.EnqueueTx(ctx, tx, s.tenantID, "report.scheduled_export", idemKey, payload); err != nil {
			_ = tx.Rollback(ctx)
			return result, err
		}
		nextAt := nextRunAt(time.Now(), s.frequency, s.scheduleTime)
		tag, err := tx.Exec(ctx, `
			update public.report_schedules
			set last_run_at = now(),
			    next_run_at = $2,
			    updated_at = now()
			where id = $1 and is_active = true`, s.id, nextAt)
		if err != nil || tag.RowsAffected() == 0 {
			_ = tx.Rollback(ctx)
			if err != nil {
				return result, err
			}
			continue
		}
		if err := tx.Commit(ctx); err != nil {
			return result, err
		}
		result.SchedulesTicked++
		result.EventsEnqueued++
	}
	return result, nil
}

// nextRunAt advances from now using frequency and schedule_time (HH:MM:SS) in Asia/Manila.
func nextRunAt(now time.Time, frequency, scheduleTime string) time.Time {
	loc := manilaLoc()
	nowLocal := now.In(loc)
	hh, mm, ss := 6, 0, 0
	parts := strings.Split(strings.TrimSpace(scheduleTime), ":")
	if len(parts) >= 2 {
		fmt.Sscanf(parts[0], "%d", &hh)
		fmt.Sscanf(parts[1], "%d", &mm)
		if len(parts) >= 3 {
			fmt.Sscanf(parts[2], "%d", &ss)
		}
	}
	candidate := time.Date(nowLocal.Year(), nowLocal.Month(), nowLocal.Day(), hh, mm, ss, 0, loc)
	freq := strings.ToLower(strings.TrimSpace(frequency))
	switch freq {
	case "weekly":
		if !candidate.After(nowLocal) {
			candidate = candidate.AddDate(0, 0, 7)
		}
	case "monthly":
		if !candidate.After(nowLocal) {
			candidate = candidate.AddDate(0, 1, 0)
		}
	default: // daily
		if !candidate.After(nowLocal) {
			candidate = candidate.AddDate(0, 0, 1)
		}
	}
	return candidate.UTC()
}

// EnqueueScheduledExportTx is a helper for tests and schedule CRUD handlers.
func EnqueueScheduledExportTx(ctx context.Context, tx pgx.Tx, tenantID, scheduleID int64, reportKey string, filters json.RawMessage) error {
	payload := scheduledExportPayload{
		ScheduleID: scheduleID,
		ReportKey:  reportKey,
		Filters:    filters,
	}
	idemKey := fmt.Sprintf("report.scheduled_export:%d:%d", scheduleID, time.Now().UnixNano())
	return outbox.EnqueueTx(ctx, tx, tenantID, "report.scheduled_export", idemKey, payload)
}

type scheduleRow struct {
	ID               int64           `json:"id"`
	ReportKey        string          `json:"report_key"`
	ReportLabel      string          `json:"report_label,omitempty"`
	Frequency        string          `json:"frequency"`
	ScheduleTime     string          `json:"schedule_time"`
	Filters          json.RawMessage `json:"filters"`
	IsActive         bool            `json:"is_active"`
	NextRunAt        string          `json:"next_run_at"`
	LastRunAt        *string         `json:"last_run_at,omitempty"`
	CreatedByUserID  *int64          `json:"created_by_user_id,omitempty"`
}

type scheduleBody struct {
	ReportKey    string          `json:"report_key"`
	Frequency    string          `json:"frequency"`
	ScheduleTime string          `json:"schedule_time"`
	Filters      json.RawMessage `json:"filters"`
	IsActive     *bool           `json:"is_active"`
}

func listSchedules(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, _ := auth.FromContext(r.Context())
		rows, err := pool.Query(r.Context(), `
			select id, report_key, frequency, schedule_time::text, filters, is_active,
			       next_run_at::text, last_run_at::text, created_by_user_id
			from public.report_schedules
			where tenant_id = $1 and created_by_user_id = $2
			order by updated_at desc
			limit 100`, tu.TenantID, tu.AppUserID)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Failed to list schedules.", "ERR_INTERNAL")
			return
		}
		defer rows.Close()
		var out []scheduleRow
		for rows.Next() {
			var row scheduleRow
			var last *string
			var createdBy *int64
			if err := rows.Scan(&row.ID, &row.ReportKey, &row.Frequency, &row.ScheduleTime, &row.Filters,
				&row.IsActive, &row.NextRunAt, &last, &createdBy); err != nil {
				response.Err(w, http.StatusInternalServerError, "Failed to read schedules.", "ERR_INTERNAL")
				return
			}
			row.LastRunAt = last
			row.CreatedByUserID = createdBy
			if def, ok := FindByKey(row.ReportKey); ok {
				row.ReportLabel = def.Label
			}
			out = append(out, row)
		}
		response.OK(w, out, "OK")
	}
}

func createSchedule(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, _ := auth.FromContext(r.Context())
		var body scheduleBody
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			response.Err(w, http.StatusBadRequest, "Invalid JSON body.", "ERR_BAD_REQUEST")
			return
		}
		key := strings.TrimSpace(body.ReportKey)
		freq := strings.ToLower(strings.TrimSpace(body.Frequency))
		if freq == "" {
			freq = "daily"
		}
		st := strings.TrimSpace(body.ScheduleTime)
		if st == "" {
			st = "06:00:00"
		}
		errs := map[string]string{}
		if key == "" {
			errs["report_key"] = "Report is required."
		} else if _, ok := FindByKey(key); !ok {
			errs["report_key"] = "Unknown report."
		}
		if freq != "daily" && freq != "weekly" && freq != "monthly" {
			errs["frequency"] = "Use daily, weekly, or monthly."
		}
		if len(errs) > 0 {
			response.Validation(w, errs)
			return
		}
		filters := body.Filters
		if len(filters) == 0 {
			filters = json.RawMessage(`{}`)
		}
		next := nextRunAt(time.Now(), freq, st)
		var id int64
		err := pool.QueryRow(r.Context(), `
			insert into public.report_schedules
			  (tenant_id, report_key, frequency, schedule_time, filters, is_active, next_run_at, created_by_user_id)
			values ($1, $2, $3, $4::time, $5, true, $6, $7)
			returning id`,
			tu.TenantID, key, freq, st, filters, next, tu.AppUserID).Scan(&id)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Failed to create schedule.", "ERR_INTERNAL")
			return
		}
		response.OK(w, map[string]int64{"id": id}, "Created.")
	}
}

func patchSchedule(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, _ := auth.FromContext(r.Context())
		id, err := parseScheduleID(chi.URLParam(r, "id"))
		if err != nil {
			response.Err(w, http.StatusBadRequest, "Invalid id.", "ERR_BAD_REQUEST")
			return
		}
		var body scheduleBody
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			response.Err(w, http.StatusBadRequest, "Invalid JSON body.", "ERR_BAD_REQUEST")
			return
		}
		freq := strings.ToLower(strings.TrimSpace(body.Frequency))
		st := strings.TrimSpace(body.ScheduleTime)
		active := true
		if body.IsActive != nil {
			active = *body.IsActive
		}
		tag, err := pool.Exec(r.Context(), `
			update public.report_schedules set
			  frequency = case when $4 <> '' then $4 else frequency end,
			  schedule_time = case when $5 <> '' then $5::time else schedule_time end,
			  filters = coalesce($6, filters),
			  is_active = $7,
			  next_run_at = case
			    when $4 <> '' or $5 <> '' then $8
			    else next_run_at
			  end,
			  updated_at = now()
			where id = $1 and tenant_id = $2 and created_by_user_id = $3`,
			id, tu.TenantID, tu.AppUserID, freq, st, nullIfEmptyJSON(body.Filters), active,
			nextRunAt(time.Now(), coalesceFreq(freq, "daily"), coalesceTime(st, "06:00:00")))
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Failed to update schedule.", "ERR_INTERNAL")
			return
		}
		if tag.RowsAffected() == 0 {
			response.Err(w, http.StatusNotFound, "Schedule not found.", "ERR_NOT_FOUND")
			return
		}
		response.OK(w, map[string]int64{"id": id}, "Updated.")
	}
}

func deleteSchedule(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, _ := auth.FromContext(r.Context())
		id, err := parseScheduleID(chi.URLParam(r, "id"))
		if err != nil {
			response.Err(w, http.StatusBadRequest, "Invalid id.", "ERR_BAD_REQUEST")
			return
		}
		tag, err := pool.Exec(r.Context(), `
			delete from public.report_schedules
			where id = $1 and tenant_id = $2 and created_by_user_id = $3`,
			id, tu.TenantID, tu.AppUserID)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Failed to delete schedule.", "ERR_INTERNAL")
			return
		}
		if tag.RowsAffected() == 0 {
			response.Err(w, http.StatusNotFound, "Schedule not found.", "ERR_NOT_FOUND")
			return
		}
		response.OK(w, map[string]bool{"deleted": true}, "Deleted.")
	}
}

func parseScheduleID(raw string) (int64, error) {
	var id int64
	_, err := fmt.Sscanf(strings.TrimSpace(raw), "%d", &id)
	if err != nil || id <= 0 {
		return 0, fmt.Errorf("invalid id")
	}
	return id, nil
}

func nullIfEmptyJSON(b json.RawMessage) any {
	if len(b) == 0 {
		return nil
	}
	return b
}

func coalesceFreq(v, d string) string {
	if strings.TrimSpace(v) == "" {
		return d
	}
	return v
}

func coalesceTime(v, d string) string {
	if strings.TrimSpace(v) == "" {
		return d
	}
	return v
}
