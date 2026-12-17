package copilot

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// maybeEmitBudgetAlerts inserts at most one in-app alert row per kind/period (D6).
// When a row is newly inserted, owners/admins also get a bell notification (crm_notifications).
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
		if insertAlertOnce(ctx, pool, tenantID, "tokens_day_80", today) {
			emitBudgetBellNotifications(ctx, pool, tenantID, "tokens_day_80", today)
		}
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
		if insertAlertOnce(ctx, pool, tenantID, "voice_day_80", today) {
			emitBudgetBellNotifications(ctx, pool, tenantID, "voice_day_80", today)
		}
	}

	peso, perr := MonthSpendPHP(ctx, pool, tenantID, month)
	if perr != nil {
		log.Printf("copilot budget alert month spend: %v", perr)
		return
	}
	capPeso := s.EffectiveMonthlyPesoBudget()
	periodMonth := month[:7]
	if capPeso > 0 && peso >= 0.8*capPeso {
		if insertAlertOnce(ctx, pool, tenantID, "peso_month_80", periodMonth) {
			emitBudgetBellNotifications(ctx, pool, tenantID, "peso_month_80", periodMonth)
		}
	}
}

func insertAlertOnce(ctx context.Context, pool *pgxpool.Pool, tenantID int64, kind, periodKey string) bool {
	tag, err := pool.Exec(ctx, `
		insert into public.copilot_budget_alerts (tenant_id, kind, period_key)
		values ($1, $2, $3)
		on conflict (tenant_id, kind, period_key) do nothing`,
		tenantID, kind, periodKey)
	if err != nil {
		log.Printf("copilot budget alert: %v", err)
		return false
	}
	return tag.RowsAffected() > 0
}

func budgetAlertBellCopy(kind string) (title, body string) {
	switch kind {
	case "tokens_day_80":
		return "Baiko nearing daily token limit", "Your company has used about 80% of today's Baiko token limit. Check Baiko usage in admin settings if you need to adjust limits."
	case "voice_day_80":
		return "Baiko nearing daily voice limit", "Your company has used about 80% of today's Baiko voice limit. Check Baiko usage in admin settings if you need to adjust limits."
	case "peso_month_80":
		return "Baiko nearing monthly spend cap", "Your company has used about 80% of this month's Baiko spend cap (₱). Check Baiko usage in admin settings."
	default:
		return "Baiko usage alert", "Your company is nearing a Baiko usage limit."
	}
}

func emitBudgetBellNotifications(ctx context.Context, pool *pgxpool.Pool, tenantID int64, kind, periodKey string) {
	recipients := baikoBudgetBellRecipientIDs(ctx, pool, tenantID)
	if len(recipients) == 0 {
		return
	}
	title, body := budgetAlertBellCopy(kind)
	for _, userID := range recipients {
		dedupe := fmt.Sprintf("baiko:%s:%s:%d", kind, periodKey, userID)
		_, err := pool.Exec(ctx, `
			insert into public.crm_notifications
			  (tenant_id, user_id, rule_id, severity, title, body, entity_type, entity_id, dedupe_key, actor_user_id, source)
			values ($1, $2, null, 'warning', $3, $4, 'copilot', null, $5, null, 'baiko')
			on conflict (tenant_id, dedupe_key) do nothing`,
			tenantID, userID, title, body, dedupe)
		if err != nil {
			log.Printf("copilot budget bell: %v", err)
		}
	}
}

// baikoBudgetBellRecipientIDs is tenant owners and admins who can open Baiko usage settings.
func baikoBudgetBellRecipientIDs(ctx context.Context, pool *pgxpool.Pool, tenantID int64) []int64 {
	rows, err := pool.Query(ctx, `
		select distinct u.id
		from public.users u
		join public.tenants t on t.id = u.tenant_id
		where u.tenant_id = $1 and u.status = 'active'
		  and (
		    u.id = t.owner_user_id
		    or exists (
		      select 1 from public.tenant_role_permissions rp
		      where rp.tenant_id = u.tenant_id
		        and rp.role_code = u.tenant_role
		        and rp.permission_code = 'user_management.users'
		        and rp.access_level in ('read', 'write')
		    )
		  )
		order by u.id`, tenantID)
	if err != nil {
		log.Printf("copilot budget bell recipients: %v", err)
		return nil
	}
	defer rows.Close()
	var ids []int64
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			continue
		}
		if id > 0 {
			ids = append(ids, id)
		}
	}
	return ids
}