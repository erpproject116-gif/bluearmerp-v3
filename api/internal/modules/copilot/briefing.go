package copilot

import (
	"context"
	"fmt"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/dashboard"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

func getBriefing(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireCopilotUseRead(w, r, pool, tu) {
			return
		}
		s := LoadSettings(r.Context(), pool, tu.TenantID)
		if !s.ProactiveBriefingEnabled {
			writeOK(w, map[string]any{
				"enabled": false,
				"lines":   []string{},
				"message": "Morning briefing is off for this company.",
			}, "OK")
			return
		}
		lines, hints := buildBriefing(r.Context(), pool, tu)
		writeOK(w, map[string]any{
			"enabled": true,
			"lines":   lines,
			"hints":   hints,
			"deep_link": "/app/baiko",
			"used_ai": false,
		}, "OK")
	}
}

func buildBriefing(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser) (lines []string, hints []map[string]string) {
	lines = []string{}
	hints = []map[string]string{}
	if !tu.HasPermission("dashboard.kpis", auth.AccessRead) {
		lines = append(lines, "Open Dashboard for today’s pulse (permission needed for live numbers).")
		return lines, hints
	}
	snap := dashboard.LoadFinancialHealth(ctx, pool, tu.TenantID)
	if snap.OverdueAlertCount > 0 {
		lines = append(lines, fmt.Sprintf("%d overdue customer alert(s) need a look.", snap.OverdueAlertCount))
		hints = append(hints, map[string]string{
			"kind":   "overdue",
			"reason": "Financial Health overdue alerts are above zero.",
			"href":   "/app/finance/reports/ar-aging",
		})
	}
	if snap.Cash.InflowMTD > 0 || snap.Cash.OutflowMTD > 0 {
		lines = append(lines, fmt.Sprintf("Cash pulse this month: in ₱%.0f · out ₱%.0f.", snap.Cash.InflowMTD, snap.Cash.OutflowMTD))
	}
	if snap.Receivables.Total > 0 {
		lines = append(lines, fmt.Sprintf("Open receivables about ₱%.0f.", snap.Receivables.Total))
	}
	if len(lines) == 0 {
		lines = append(lines, "No urgent money alerts from Financial Health right now.")
	}
	return lines, hints
}

// SuggestRememberPatterns returns optional "Remember this?" chips (never auto-saved).
func SuggestRememberPatterns(query, answer string) []string {
	q := strings.ToLower(query + " " + answer)
	out := []string{}
	if strings.Contains(q, "branch") || strings.Contains(q, "makati") || strings.Contains(q, "cebu") {
		out = append(out, "Remember our usual branch when I ask about stock?")
	}
	if strings.Contains(q, "utang") || strings.Contains(q, "overdue") || strings.Contains(q, "receivable") {
		out = append(out, "Remember that \"utang\" means receivables for me?")
	}
	if len(out) > 2 {
		out = out[:2]
	}
	return out
}
