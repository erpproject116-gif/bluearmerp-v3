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
			"notice": "Baiko may send masked questions and tool results to Qwen (Alibaba Cloud Singapore) to answer. Nothing is posted until you Approve. You can export or delete your Baiko chats anytime.",
		}, "OK")
	}
}

func postPrivacyAck(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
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
		ctx := r.Context()
		// Keep audits. Delete user sessions (messages cascade if FK), feedback, memory, privacy ack.
		_, _ = pool.Exec(ctx, `delete from public.copilot_memory_items where tenant_id = $1 and user_id = $2`, tu.TenantID, tu.AppUserID)
		_, _ = pool.Exec(ctx, `delete from public.copilot_feedback where tenant_id = $1 and user_id = $2`, tu.TenantID, tu.AppUserID)
		_, _ = pool.Exec(ctx, `delete from public.copilot_privacy_acks where tenant_id = $1 and user_id = $2`, tu.TenantID, tu.AppUserID)
		_, _ = pool.Exec(ctx, `delete from public.copilot_sessions where tenant_id = $1 and user_id = $2`, tu.TenantID, tu.AppUserID)
		writeOK(w, map[string]any{"deleted": true, "audits_kept": true}, "Your Baiko chats and notes were removed. Audit records were kept.")
	}
}
