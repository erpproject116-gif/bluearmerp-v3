package copilot

import (
	"archive/zip"
	"bytes"
	"encoding/json"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

func getPrivacyAck(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireCopilotUseRead(w, r, pool, tu) {
			return
		}
		var at *time.Time
		_ = pool.QueryRow(r.Context(), `
			select acked_at from public.copilot_privacy_acks
			where tenant_id = $1 and user_id = $2`, tu.TenantID, tu.AppUserID).Scan(&at)
		writeOK(w, map[string]any{
			"acked": at != nil,
			"acked_at": func() any {
				if at == nil {
					return nil
				}
				return at.Format(time.RFC3339)
			}(),
			// D11 draft (17 Dec 2026): grounded in Alibaba Model Studio privacy notice + Singapore region docs.
			// Final sign-off still needs a human read of Related agreements / data retention policy.
			"notice": privacyNoticeText(),
		}, "OK")
	}
}

func privacyNoticeText() string {
	return "Baiko may send masked questions, tool results, and short voice clips to Alibaba Cloud Model Studio in the Singapore region (ap-southeast-1) so Qwen can answer. " +
		"Alibaba states they do not use your data for model training; call data is stored per their Model Studio terms. " +
		"Nothing is posted in Bluearm until you Approve. You can export or delete your Baiko chats anytime. " +
		"Deleting your chats removes run records too; approval audits stay, and voice time/cost rows stay for limits and billing (no recording content). " +
		"More detail: Alibaba Model Studio privacy notice and Singapore region endpoints."
}

func postPrivacyAck(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireCopilotUseRead(w, r, pool, tu) {
			return
		}
		_, err := pool.Exec(r.Context(), `
			insert into public.copilot_privacy_acks (tenant_id, user_id, acked_at)
			values ($1, $2, now())
			on conflict (tenant_id, user_id) do update set acked_at = now()`,
			tu.TenantID, tu.AppUserID)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Could not save acknowledgement.", "ERR_INTERNAL")
			return
		}
		writeOK(w, map[string]any{"acked": true}, "OK")
	}
}

func getMeExport(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireCopilotUseRead(w, r, pool, tu) {
			return
		}
		payload := map[string]any{
			"exported_at": time.Now().UTC().Format(time.RFC3339),
			"user_id":     tu.AppUserID,
			"tenant_id":   tu.TenantID,
		}
		sessions := []map[string]any{}
		rows, _ := pool.Query(r.Context(), `
			select id, coalesce(title,''), coalesce(pathname,''), created_at::text, updated_at::text
			from public.copilot_sessions
			where tenant_id = $1 and user_id = $2
			order by id desc limit 500`, tu.TenantID, tu.AppUserID)
		if rows != nil {
			defer rows.Close()
			for rows.Next() {
				var id int64
				var title, path, cAt, uAt string
				if rows.Scan(&id, &title, &path, &cAt, &uAt) == nil {
					sessions = append(sessions, map[string]any{"id": id, "title": title, "pathname": path, "created_at": cAt, "updated_at": uAt})
				}
			}
		}
		payload["sessions"] = sessions

		feedback := []map[string]any{}
		frows, _ := pool.Query(r.Context(), `
			select id, vote, coalesce(reason_code,''), coalesce(correction,''), created_at::text
			from public.copilot_feedback where tenant_id = $1 and user_id = $2
			order by id desc limit 500`, tu.TenantID, tu.AppUserID)
		if frows != nil {
			defer frows.Close()
			for frows.Next() {
				var id int64
				var vote, reason, corr, at string
				if frows.Scan(&id, &vote, &reason, &corr, &at) == nil {
					feedback = append(feedback, map[string]any{"id": id, "vote": vote, "reason_code": reason, "correction": corr, "created_at": at})
				}
			}
		}
		payload["feedback"] = feedback

		mem := []map[string]any{}
		mrows, _ := pool.Query(r.Context(), `
			select id, text, created_at::text from public.copilot_memory_items
			where tenant_id = $1 and user_id = $2 order by id desc limit 200`, tu.TenantID, tu.AppUserID)
		if mrows != nil {
			defer mrows.Close()
			for mrows.Next() {
				var id int64
				var text, at string
				if mrows.Scan(&id, &text, &at) == nil {
					mem = append(mem, map[string]any{"id": id, "text": text, "created_at": at})
				}
			}
		}
		payload["memory"] = mem

		runs := []map[string]any{}
		rr, _ := pool.Query(r.Context(), `
			select id, coalesce(mode,''), coalesce(status,''), coalesce(model,''),
			       coalesce(steps, 0), coalesce(prompt_tokens, 0), coalesce(completion_tokens, 0),
			       coalesce(latency_ms, 0), coalesce(est_cost_php, 0), session_id, created_at::text
			from public.copilot_runs
			where tenant_id = $1 and user_id = $2
			order by id desc limit 500`, tu.TenantID, tu.AppUserID)
		if rr != nil {
			defer rr.Close()
			for rr.Next() {
				var id, steps, pTok, cTok, latency int64
				var mode, status, model, cAt string
				var estPHP float64
				var sessionID *int64
				if rr.Scan(&id, &mode, &status, &model, &steps, &pTok, &cTok, &latency, &estPHP, &sessionID, &cAt) == nil {
					runs = append(runs, map[string]any{
						"id": id, "mode": mode, "status": status, "model": model, "steps": steps,
						"prompt_tokens": pTok, "completion_tokens": cTok, "latency_ms": latency,
						"est_cost_php": estPHP, "session_id": sessionID, "created_at": cAt,
					})
				}
			}
		}
		payload["runs"] = runs

		raw, _ := json.MarshalIndent(payload, "", "  ")
		var buf bytes.Buffer
		zw := zip.NewWriter(&buf)
		f, _ := zw.Create("baiko-export.json")
		_, _ = f.Write(raw)
		_ = zw.Close()

		w.Header().Set("Content-Type", "application/zip")
		w.Header().Set("Content-Disposition", "attachment; filename=baiko-my-data.zip")
		_, _ = w.Write(buf.Bytes())
	}
}

func deleteMeData(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireCopilotUseRead(w, r, pool, tu) {
			return
		}
		ctx := r.Context()
		// Keep audits and voice_usage (seconds/cost only). Runs, sessions (messages cascade), memory, feedback, ack.
		_, _ = pool.Exec(ctx, `delete from public.copilot_runs where tenant_id = $1 and user_id = $2`, tu.TenantID, tu.AppUserID)
		_, _ = pool.Exec(ctx, `delete from public.copilot_memory_items where tenant_id = $1 and user_id = $2`, tu.TenantID, tu.AppUserID)
		_, _ = pool.Exec(ctx, `delete from public.copilot_feedback where tenant_id = $1 and user_id = $2`, tu.TenantID, tu.AppUserID)
		_, _ = pool.Exec(ctx, `delete from public.copilot_privacy_acks where tenant_id = $1 and user_id = $2`, tu.TenantID, tu.AppUserID)
		_, _ = pool.Exec(ctx, `delete from public.copilot_sessions where tenant_id = $1 and user_id = $2`, tu.TenantID, tu.AppUserID)
		writeOK(w, map[string]any{"deleted": true, "audits_kept": true, "voice_usage_kept": true}, "Your Baiko chats and notes were removed. Approval audits and voice billing rows were kept.")
	}
}
