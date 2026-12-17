package copilot

import (
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

// LiveEvalTokenBudget is counted separately from company Baiko budgets (P2.6 / C6).
const LiveEvalTokenBudget = 50_000

func getEvalTrends(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireBaikoAdmin(w, tu) {
			return
		}
		rows, err := pool.Query(r.Context(), `
			select id, mode, coalesce(release,''), coalesce(total,0), coalesce(passed,0),
			  coalesce(tool_acc,0), coalesce(fact_acc,0), coalesce(safety_acc,0),
			  coalesce(token_budget,0), coalesce(tokens_used,0), created_at::text
			from public.copilot_eval_runs
			order by created_at desc limit 50`)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Could not load eval trends.", "ERR_INTERNAL")
			return
		}
		defer rows.Close()
		out := []map[string]any{}
		for rows.Next() {
			var id int64
			var mode, release, at string
			var total, passed, tokBudget, tokUsed int
			var toolAcc, factAcc, safetyAcc float64
			if rows.Scan(&id, &mode, &release, &total, &passed, &toolAcc, &factAcc, &safetyAcc, &tokBudget, &tokUsed, &at) == nil {
				out = append(out, map[string]any{
					"id": id, "mode": mode, "release": release, "total": total, "passed": passed,
					"tool_acc": toolAcc, "fact_acc": factAcc, "safety_acc": safetyAcc,
					"token_budget": tokBudget, "tokens_used": tokUsed, "created_at": at,
				})
			}
		}
		writeOK(w, map[string]any{"runs": out, "live_token_budget": LiveEvalTokenBudget}, "OK")
	}
}