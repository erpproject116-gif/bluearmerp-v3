package copilot

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/aibudget"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

var (
	ErrBudgetCompanyDay = aibudget.ErrCompanyDayTokens
	ErrBudgetUserDay    = aibudget.ErrUserDayTokens
	ErrBudgetMonthPeso  = aibudget.ErrMonthPeso
	ErrBudgetCheck      = aibudget.ErrBudgetCheck
)

// CheckTokenBudgets fail-closed: blocks model calls when any budget is hit or the check errors.
func CheckTokenBudgets(ctx context.Context, pool *pgxpool.Pool, tenantID, userID int64, s TenantSettings, envCap int64) error {
	lim := aibudget.LimitsFromValues(
		s.EffectiveDailyTokenBudget(),
		s.EffectiveUserDailyTokenBudget(),
		s.EffectiveMonthlyPesoBudget(),
		s.EffectiveDailyVoiceSeconds(),
		s.EffectiveUserDailyVoiceSeconds(),
	)
	err := aibudget.Check(ctx, pool, tenantID, userID, lim, envCap)
	if err == nil {
		return nil
	}
	if errors.Is(err, aibudget.ErrCompanyDayTokens) {
		return ErrBudgetCompanyDay
	}
	if errors.Is(err, aibudget.ErrUserDayTokens) {
		return ErrBudgetUserDay
	}
	if errors.Is(err, aibudget.ErrMonthPeso) {
		return ErrBudgetMonthPeso
	}
	return ErrBudgetCheck
}

// RecordTokenBudgets writes tenant + user daily usage and estimated ₱ by model.
func RecordTokenBudgets(ctx context.Context, pool *pgxpool.Pool, tenantID, userID int64, model string, u llm.Usage) {
	aibudget.RecordTokens(ctx, pool, tenantID, userID, model, u)
}

// MonthSpendPHP returns token + voice estimated ₱ for the Manila month.
func MonthSpendPHP(ctx context.Context, pool *pgxpool.Pool, tenantID int64, monthStart string) (float64, error) {
	return aibudget.MonthSpendPHP(ctx, pool, tenantID, monthStart)
}