package copilot

import (
	"encoding/json"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

type feedbackBody struct {
	RunID      *int64  `json:"run_id"`
	DraftID    *string `json:"draft_id"`
	Vote       string  `json:"vote"`
	ReasonCode string  `json:"reason_code"`
	Correction string  `json:"correction"`
}

func postFeedback(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireCopilotUseRead(w, r, pool, tu) {
			return
		}
		var body feedbackBody
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			response.Validation(w, map[string]string{"body": "Invalid JSON."})
			return
		}
		vote := strings.ToLower(strings.TrimSpace(body.Vote))
		if vote != "up" && vote != "down" {
			response.Validation(w, map[string]string{"vote": "Vote must be up or down."})
			return
		}
		if body.RunID == nil && (body.DraftID == nil || strings.TrimSpace(*body.DraftID) == "") {
			response.Validation(w, map[string]string{"run_id": "Run or draft is required."})
			return
		}
		reason := strings.TrimSpace(body.ReasonCode)
		if len(reason) > 40 {
			reason = reason[:40]
		}
		corr := strings.TrimSpace(body.Correction)
		if len(corr) > 2000 {
			corr = corr[:2000]
		}
		var draft any
		if body.DraftID != nil && strings.TrimSpace(*body.DraftID) != "" {
			draft = strings.TrimSpace(*body.DraftID)
		}
		var id int64
		err := pool.QueryRow(r.Context(), `
			insert into public.copilot_feedback (tenant_id, user_id, run_id, draft_id, vote, reason_code, correction)
			values ($1, $2, $3, $4::uuid, $5, nullif($6,''), nullif($7,''))
			on conflict (tenant_id, user_id, run_id) do update set
			  vote = excluded.vote,
			  reason_code = excluded.reason_code,
			  correction = excluded.correction,
			  draft_id = coalesce(excluded.draft_id, public.copilot_feedback.draft_id),
			  created_at = now()
			returning id`,
			tu.TenantID, tu.AppUserID, body.RunID, draft, vote, reason, corr,
		).Scan(&id)
		if err != nil {
			// Unique on run_id fails when run_id is null; try plain insert for draft-only.
			err2 := pool.QueryRow(r.Context(), `
				insert into public.copilot_feedback (tenant_id, user_id, run_id, draft_id, vote, reason_code, correction)
				values ($1, $2, $3, $4::uuid, $5, nullif($6,''), nullif($7,''))
				returning id`,
				tu.TenantID, tu.AppUserID, body.RunID, draft, vote, reason, corr,
			).Scan(&id)
			if err2 != nil {
				response.Err(w, http.StatusInternalServerError, "Could not save feedback.", "ERR_INTERNAL")
				return
			}
		}
		writeOK(w, map[string]any{"id": id}, "Feedback saved.")
	}
}
