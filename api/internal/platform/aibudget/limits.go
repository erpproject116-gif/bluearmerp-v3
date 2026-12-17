package aibudget

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// D5 plan defaults (stored 0 or less is treated as default, never unlimited).
const (
	DefaultDailyVoiceSeconds     = 1800
	DefaultUserDailyVoiceSeconds = 300
	DefaultDailyTokenBudget      = int64(500_000)
	DefaultUserDailyTokenBudget  = int64(100_000)
	DefaultMonthlyPesoBudget     = 500.0

	MaxDailyTokenBudgetCompany = int64(2_000_000)
	MaxDailyTokenBudgetUser    = int64(500_000)
	MinDailyTokenBudget        = int64(1)

	MaxDailyVoiceSecondsCompany = 7200
	MaxDailyVoiceSecondsUser    = 1800
	MinDailyVoiceSecondsCompany = 60
	MinDailyVoiceSecondsUser    = 30

	MaxMonthlyPesoBudget = 5000.0
	MinMonthlyPesoBudget = 1.0
)

// Limits holds effective Baiko spend caps for one tenant.
type Limits struct {
	DailyTokenBudget            int64
	UserDailyTokenBudget        int64
	MonthlyPesoBudget           float64
	DailyVoiceSecondsBudget     int
	UserDailyVoiceSecondsBudget int
}

func effectiveInt64(v *int64, def int64) int64 {
	if v == nil || *v <= 0 {
		return def
	}
	return *v
}

func effectiveInt(v *int, def int) int {
	if v == nil || *v <= 0 {
		return def
	}
	return *v
}

func effectiveFloat(v *float64, def float64) float64 {
	if v == nil || *v <= 0 {
		return def
	}
	return *v
}

// LoadLimits reads copilot_settings for tenantID (missing row → defaults).
func LoadLimits(ctx context.Context, pool *pgxpool.Pool, tenantID int64) (Limits, error) {
	if pool == nil || tenantID <= 0 {
		return Limits{
			DailyTokenBudget:            DefaultDailyTokenBudget,
			UserDailyTokenBudget:        DefaultUserDailyTokenBudget,
			MonthlyPesoBudget:           DefaultMonthlyPesoBudget,
			DailyVoiceSecondsBudget:     DefaultDailyVoiceSeconds,
			UserDailyVoiceSecondsBudget: DefaultUserDailyVoiceSeconds,
		}, nil
	}
	var dailyBudget, userDailyBudget *int64
	var monthlyPeso *float64
	var dailyVoice, userDailyVoice *int
	err := pool.QueryRow(ctx, `
		select daily_token_budget, user_daily_token_budget, monthly_peso_budget,
		  daily_voice_seconds_budget, user_daily_voice_seconds_budget
		from public.copilot_settings
		where tenant_id = $1`, tenantID).Scan(&dailyBudget, &userDailyBudget, &monthlyPeso, &dailyVoice, &userDailyVoice)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Limits{
				DailyTokenBudget:            DefaultDailyTokenBudget,
				UserDailyTokenBudget:        DefaultUserDailyTokenBudget,
				MonthlyPesoBudget:           DefaultMonthlyPesoBudget,
				DailyVoiceSecondsBudget:     DefaultDailyVoiceSeconds,
				UserDailyVoiceSecondsBudget: DefaultUserDailyVoiceSeconds,
			}, nil
		}
		return Limits{}, err
	}
	return Limits{
		DailyTokenBudget:            effectiveInt64(dailyBudget, DefaultDailyTokenBudget),
		UserDailyTokenBudget:        effectiveInt64(userDailyBudget, DefaultUserDailyTokenBudget),
		MonthlyPesoBudget:           effectiveFloat(monthlyPeso, DefaultMonthlyPesoBudget),
		DailyVoiceSecondsBudget:     effectiveInt(dailyVoice, DefaultDailyVoiceSeconds),
		UserDailyVoiceSecondsBudget: effectiveInt(userDailyVoice, DefaultUserDailyVoiceSeconds),
	}, nil
}

// LimitsFromCopilot builds Limits from copilot tenant settings effective getters.
func LimitsFromValues(dailyToken, userDailyToken int64, monthlyPeso float64, dailyVoice, userDailyVoice int) Limits {
	return Limits{
		DailyTokenBudget:            dailyToken,
		UserDailyTokenBudget:        userDailyToken,
		MonthlyPesoBudget:           monthlyPeso,
		DailyVoiceSecondsBudget:     dailyVoice,
		UserDailyVoiceSecondsBudget: userDailyVoice,
	}
}