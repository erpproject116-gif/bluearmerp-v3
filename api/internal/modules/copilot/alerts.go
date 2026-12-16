package copilot

import (
	"context"
	"log"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// maybeEmitBudgetAlerts inserts at most one in-app alert row per kind/period (D6).
// Admins see these on the usage tab (P3); no email/SMS.
func maybeEmitBudgetAlerts(ctx context.Context, pool *pgxpool.Pool, tenantID int64) {
	if pool == nil || tenantID <= 0 {
		return
	}
	s := LoadSettings(ctx, pool, tenantID)
	today := ManilaDate(time.Now())
	month := ManilaMonthStart(time.Now())

	var tokenUsed int64
	_ = pool.QueryRow(ctx, `
		select coalesce(total_tokens, 0) from public.copilot_usage_daily
		where tenant_id = $1 and usage_date = $2::date`, tenantID, today).Scan(&tokenUsed)
	capTok := s.EffectiveDailyTokenBudget()
	if capTok > 0 && float64(tokenUsed) >= 0.8*float64(capTok) {
		insertAlertOnce(ctx, pool, tenantID, "tokens_day_80", today)
	}

	var voiceUsed int
	_ = pool.QueryRow(ctx, `
		select coalesce(sum(seconds), 0)::int from public.copilot_voice_usage
		where tenant_id = $1
		  and created_at >= ($2::date at time zone 'Asia/Manila')
		  and created_at < (($2::date + 1) at time zone 'Asia/Manila')`,
		tenantID, today).Scan(&voiceUsed)
	capVoice := s.EffectiveDailyVoiceSeconds()
	if capVoice > 0 && float64(voiceUsed) >= 0.8*float64(capVoice) {
		insertAlertOnce(ctx, pool, tenantID, "voice_day_80", today)
	}

	var peso float64
	_ = pool.QueryRow(ctx, `
		select coalesce(sum(est_cost_php), 0) from public.copilot_usage_daily
		where tenant_id = $1 and usage_date >= $2::date`, tenantID, month).Scan(&peso)
	capPeso := s.EffectiveMonthlyPesoBudget()
	if capPeso > 0 && peso >= 0.8*capPeso {
		insertAlertOnce(ctx, pool, tenantID, "peso_month_80", month[:7])
	}
}

func insertAlertOnce(ctx context.Context, pool *pgxpool.Pool, tenantID int64, kind, periodKey string) {
	_, err := pool.Exec(ctx, `
		insert into public.copilot_budget_alerts (tenant_id, kind, period_key)
		values ($1, $2, $3)
		on conflict (tenant_id, kind, period_key) do nothing`,
		tenantID, kind, periodKey)
	if err != nil {
		log.Printf("copilot budget alert: %v", err)
	}
}
