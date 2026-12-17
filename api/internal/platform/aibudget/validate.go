package aibudget

import (
	"fmt"
	"math"
)

// ValidateStoredLimits rejects 0, negative, out-of-range, or user above company values.
// Returns a plain field → message map suitable for HTTP 422.
func ValidateStoredLimits(
	companyTokens, userTokens int64,
	monthlyPeso float64,
	companyVoiceSec, userVoiceSec int,
) map[string]string {
	errs := map[string]string{}
	if companyTokens < MinDailyTokenBudget || companyTokens > MaxDailyTokenBudgetCompany {
		errs["daily_token_budget"] = fmt.Sprintf("Enter a daily token limit between %d and %d.", MinDailyTokenBudget, MaxDailyTokenBudgetCompany)
	}
	if userTokens < MinDailyTokenBudget || userTokens > MaxDailyTokenBudgetUser {
		errs["user_daily_token_budget"] = fmt.Sprintf("Enter a per-user token limit between %d and %d.", MinDailyTokenBudget, MaxDailyTokenBudgetUser)
	}
	if userTokens > companyTokens {
		errs["user_daily_token_budget"] = "Per-user token limit cannot be higher than the company daily limit."
	}
	if monthlyPeso < MinMonthlyPesoBudget || monthlyPeso > MaxMonthlyPesoBudget {
		errs["monthly_peso_budget"] = fmt.Sprintf("Enter a monthly peso limit between %.0f and %.0f.", MinMonthlyPesoBudget, MaxMonthlyPesoBudget)
	}
	if companyVoiceSec < MinDailyVoiceSecondsCompany || companyVoiceSec > MaxDailyVoiceSecondsCompany {
		errs["daily_voice_seconds_budget"] = fmt.Sprintf("Enter a company voice limit between %d and %d seconds per day.", MinDailyVoiceSecondsCompany, MaxDailyVoiceSecondsCompany)
	}
	if userVoiceSec < MinDailyVoiceSecondsUser || userVoiceSec > MaxDailyVoiceSecondsUser {
		errs["user_daily_voice_seconds_budget"] = fmt.Sprintf("Enter a per-user voice limit between %d and %d seconds per day.", MinDailyVoiceSecondsUser, MaxDailyVoiceSecondsUser)
	}
	if userVoiceSec > companyVoiceSec {
		errs["user_daily_voice_seconds_budget"] = "Per-user voice limit cannot be higher than the company daily limit."
	}
	return errs
}

// ParseJSONInt64 parses a limit from a decoded JSON map value.
func ParseJSONInt64(v any) (int64, bool) {
	switch x := v.(type) {
	case float64:
		if math.IsNaN(x) || math.IsInf(x, 0) || x != math.Trunc(x) {
			return 0, false
		}
		return int64(x), true
	case int64:
		return x, true
	case int:
		return int64(x), true
	default:
		return 0, false
	}
}

// ParseJSONFloat parses a numeric limit from JSON.
func ParseJSONFloat(v any) (float64, bool) {
	switch x := v.(type) {
	case float64:
		if math.IsNaN(x) || math.IsInf(x, 0) {
			return 0, false
		}
		return x, true
	case int64:
		return float64(x), true
	case int:
		return float64(x), true
	default:
		return 0, false
	}
}