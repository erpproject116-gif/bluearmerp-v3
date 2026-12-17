package aibudget

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

// Check blocks model calls when company day, user day or ₱ month budgets are hit.
// envTokenCap when > 0 is an extra company-day ceiling (the lower cap wins).
func Check(ctx context.Context, pool *pgxpool.Pool, tenantID, userID int64, lim Limits, envTokenCap int64) error {
	if pool == nil {
		return ErrBudgetCheck
	}
	companyCap := lim.DailyTokenBudget
	if envTokenCap > 0 && (companyCap <= 0 || envTokenCap < companyCap) {
		companyCap = envTokenCap
	}
	if companyCap <= 0 {
		return ErrBudgetCheck
	}
	today := UsageDate(time.Now())
	var companyUsed int64
	err := pool.QueryRow(ctx, `
		select coalesce(total_tokens, 0) from public.copilot_usage_daily
		where tenant_id = $1 and usage_date = $2::date`, tenantID, today).Scan(&companyUsed)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return ErrBudgetCheck
	}
	if companyUsed >= companyCap {
		return ErrCompanyDayTokens
	}

	userCap := lim.UserDailyTokenBudget
	if userCap <= 0 {
		return ErrBudgetCheck
	}
	if userID > 0 {
		var userUsed int64
		err = pool.QueryRow(ctx, `
			select coalesce(total_tokens, 0) from public.copilot_usage_user_daily
			where tenant_id = $1 and user_id = $2 and usage_date = $3::date`,
			tenantID, userID, today).Scan(&userUsed)
		if err != nil && !errors.Is(err, pgx.ErrNoRows) {
			return ErrBudgetCheck
		}
		if userUsed >= userCap {
			return ErrUserDayTokens
		}
	}

	pesoCap := lim.MonthlyPesoBudget
	if pesoCap <= 0 {
		return ErrBudgetCheck
	}
	monthPHP, err := MonthSpendPHP(ctx, pool, tenantID, MonthStart(time.Now()))
	if err != nil {
		return ErrBudgetCheck
	}
	if monthPHP >= pesoCap {
		return ErrMonthPeso
	}
	return nil
}

// MonthSpendPHP sums token + voice estimated ₱ for the Manila month from monthStart (inclusive).
func MonthSpendPHP(ctx context.Context, pool *pgxpool.Pool, tenantID int64, monthStart string) (float64, error) {
	if pool == nil || tenantID <= 0 {
		return 0, ErrBudgetCheck
	}
	var tokenPHP float64
	err := pool.QueryRow(ctx, `
		select coalesce(sum(est_cost_php), 0) from public.copilot_usage_daily
		where tenant_id = $1 and usage_date >= $2::date`, tenantID, monthStart).Scan(&tokenPHP)
	if err != nil {
		return 0, err
	}
	var voicePHP float64
	err = pool.QueryRow(ctx, `
		select coalesce(sum(est_cost_php), 0) from public.copilot_voice_usage
		where tenant_id = $1
		  and (created_at at time zone 'Asia/Manila')::date >= $2::date`, tenantID, monthStart).Scan(&voicePHP)
	if err != nil {
		return 0, err
	}
	return tokenPHP + voicePHP, nil
}

// CheckMonthPesoBeforeSpend returns ErrMonthPeso when month spend plus additional would hit the cap.
func CheckMonthPesoBeforeSpend(ctx context.Context, pool *pgxpool.Pool, tenantID int64, lim Limits, additionalPHP float64) error {
	if pool == nil {
		return ErrBudgetCheck
	}
	cap := lim.MonthlyPesoBudget
	if cap <= 0 {
		return ErrBudgetCheck
	}
	spent, err := MonthSpendPHP(ctx, pool, tenantID, MonthStart(time.Now()))
	if err != nil {
		return ErrBudgetCheck
	}
	if spent+additionalPHP >= cap {
		return ErrMonthPeso
	}
	return nil
}

// RecordTokens increments daily usage tables with model-priced ₱.
func RecordTokens(ctx context.Context, pool *pgxpool.Pool, tenantID, userID int64, model string, u llm.Usage) {
	if pool == nil || tenantID <= 0 {
		return
	}
	if u.TotalTokens == 0 && u.PromptTokens == 0 && u.CompletionTokens == 0 {
		return
	}
	if u.TotalTokens == 0 {
		u.TotalTokens = u.PromptTokens + u.CompletionTokens
	}
	today := UsageDate(time.Now())
	php := EstimateTokenCostPHP(model, u.PromptTokens, u.CompletionTokens)

	_, _ = pool.Exec(ctx, `
		insert into public.copilot_usage_daily (
		  tenant_id, usage_date, prompt_tokens, completion_tokens, total_tokens, call_count, est_cost_php
		) values ($1, $2::date, $3, $4, $5, 1, $6)
		on conflict (tenant_id, usage_date) do update set
		  prompt_tokens = public.copilot_usage_daily.prompt_tokens + excluded.prompt_tokens,
		  completion_tokens = public.copilot_usage_daily.completion_tokens + excluded.completion_tokens,
		  total_tokens = public.copilot_usage_daily.total_tokens + excluded.total_tokens,
		  call_count = public.copilot_usage_daily.call_count + 1,
		  est_cost_php = coalesce(public.copilot_usage_daily.est_cost_php, 0) + excluded.est_cost_php`,
		tenantID, today, u.PromptTokens, u.CompletionTokens, u.TotalTokens, php)

	if userID > 0 {
		_, _ = pool.Exec(ctx, `
			insert into public.copilot_usage_user_daily (
			  tenant_id, user_id, usage_date, prompt_tokens, completion_tokens, total_tokens, call_count, est_cost_php
			) values ($1,$2,$3::date,$4,$5,$6,1,$7)
			on conflict (tenant_id, user_id, usage_date) do update set
			  prompt_tokens = public.copilot_usage_user_daily.prompt_tokens + excluded.prompt_tokens,
			  completion_tokens = public.copilot_usage_user_daily.completion_tokens + excluded.completion_tokens,
			  total_tokens = public.copilot_usage_user_daily.total_tokens + excluded.total_tokens,
			  call_count = public.copilot_usage_user_daily.call_count + 1,
			  est_cost_php = coalesce(public.copilot_usage_user_daily.est_cost_php, 0) + excluded.est_cost_php`,
			tenantID, userID, today, u.PromptTokens, u.CompletionTokens, u.TotalTokens, php)
	}
}