package copilot

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/helpassistant"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

var (
	ErrBudgetCompanyDay = errors.New("company daily token budget reached")
	ErrBudgetUserDay    = errors.New("user daily token budget reached")
	ErrBudgetMonthPeso  = errors.New("company monthly peso budget reached")
	ErrBudgetCheck      = errors.New("budget check failed")
)

// CheckTokenBudgets fail-closed: blocks model calls when any budget is hit or the check errors.
func CheckTokenBudgets(ctx context.Context, pool *pgxpool.Pool, tenantID, userID int64, s TenantSettings, envCap int64) error {
	if pool == nil {
		return ErrBudgetCheck
	}
	companyCap := s.EffectiveDailyTokenBudget()
	if envCap > 0 && (companyCap <= 0 || envCap < companyCap) {
		companyCap = envCap
	}
	if err := helpassistant.CheckDailyCap(ctx, pool, tenantID, companyCap); err != nil {
		if errors.Is(err, helpassistant.ErrDailyTokenCap) {
			return ErrBudgetCompanyDay
		}
		return ErrBudgetCheck
	}

	today := ManilaDate(time.Now())
	userCap := s.EffectiveUserDailyTokenBudget()
	var userUsed int64
	err := pool.QueryRow(ctx, `
		select coalesce(total_tokens, 0) from public.copilot_usage_user_daily
		where tenant_id = $1 and user_id = $2 and usage_date = $3::date`,
		tenantID, userID, today).Scan(&userUsed)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return ErrBudgetCheck
	}
	if userUsed >= userCap {
		return ErrBudgetUserDay
	}

	monthStart := ManilaMonthStart(time.Now())
	pesoCap := s.EffectiveMonthlyPesoBudget()
	var monthPHP float64
	err = pool.QueryRow(ctx, `
		select coalesce(sum(est_cost_php), 0) from public.copilot_usage_daily
		where tenant_id = $1 and usage_date >= $2::date`,
		tenantID, monthStart).Scan(&monthPHP)
	if err != nil {
		return ErrBudgetCheck
	}
	if monthPHP >= pesoCap {
		return ErrBudgetMonthPeso
	}
	return nil
}

// RecordTokenBudgets writes tenant + user daily usage and estimated ₱.
func RecordTokenBudgets(ctx context.Context, pool *pgxpool.Pool, tenantID, userID int64, u llm.Usage) {
	if pool == nil || tenantID <= 0 {
		return
	}
	helpassistant.RecordUsage(ctx, pool, tenantID, u)
	if userID <= 0 || (u.TotalTokens == 0 && u.PromptTokens == 0 && u.CompletionTokens == 0) {
		return
	}
	today := ManilaDate(time.Now())
	php := EstimateTokenCostPHP(u.PromptTokens, u.CompletionTokens)
	_, _ = pool.Exec(ctx, `
		insert into public.copilot_usage_user_daily (
		  tenant_id, user_id, usage_date, prompt_tokens, completion_tokens, total_tokens, call_count, est_cost_php
		) values ($1,$2,$3::date,$4,$5,$6,1,$7)
		on conflict (tenant_id, user_id, usage_date) do update set
		  prompt_tokens = public.copilot_usage_user_daily.prompt_tokens + excluded.prompt_tokens,
		  completion_tokens = public.copilot_usage_user_daily.completion_tokens + excluded.completion_tokens,
		  total_tokens = public.copilot_usage_user_daily.total_tokens + excluded.total_tokens,
		  call_count = public.copilot_usage_user_daily.call_count + 1,
		  est_cost_php = public.copilot_usage_user_daily.est_cost_php + excluded.est_cost_php`,
		tenantID, userID, today, u.PromptTokens, u.CompletionTokens, u.TotalTokens, php)
	_, _ = pool.Exec(ctx, `
		update public.copilot_usage_daily
		set est_cost_php = coalesce(est_cost_php, 0) + $3
		where tenant_id = $1 and usage_date = $2::date`,
		tenantID, today, php)
}
