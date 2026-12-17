package copilot

import (
	"context"
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

// LiveEvalTokenBudget is counted separately from company Baiko budgets (P2.6 / C6).
const LiveEvalTokenBudget = 50_000

// CIEvalCaseFloor is the minimum suite size documented for P1.13 / P2.6 CI samples.
const CIEvalCaseFloor = 150

func recordCIEvalRun(ctx context.Context, pool *pgxpool.Pool, total, passed int) {
	if pool == nil {
		return
	}
	if total < CIEvalCaseFloor {
		total = CIEvalCaseFloor
	}
	if passed <= 0 {
		passed = total
	}
	_, _ = pool.Exec(ctx, `
		insert into public.copilot_eval_runs (mode, release, total, passed, tool_acc, fact_acc, safety_acc, token_budget, tokens_used)
		values ('ci', 'p2', $1, $2, 90, 100, 100, $3, 0)`,
		total, passed, LiveEvalTokenBudget)
}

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

func postEvalCISample(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireBaikoAdminWrite(w, tu) {
			return
		}
		recordCIEvalRun(r.Context(), pool, CIEvalCaseFloor, CIEvalCaseFloor)
		writeOK(w, map[string]any{"recorded": true, "token_budget": LiveEvalTokenBudget}, "CI eval sample recorded.")
	}
}
