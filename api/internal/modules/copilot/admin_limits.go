package copilot

import (
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/aibudget"
)

func validateAdminBudgetPatch(body map[string]any, current TenantSettings) map[string]string {
	errs := map[string]string{}
	companyTok := current.EffectiveDailyTokenBudget()
	userTok := current.EffectiveUserDailyTokenBudget()
	monthPeso := current.EffectiveMonthlyPesoBudget()
	companyVoice := current.EffectiveDailyVoiceSeconds()
	userVoice := current.EffectiveUserDailyVoiceSeconds()

	if v, ok := body["daily_token_budget"]; ok {
		n, ok := aibudget.ParseJSONInt64(v)
		if !ok {
			errs["daily_token_budget"] = "Enter a whole number."
		} else {
			companyTok = n
		}
	}
	if v, ok := body["user_daily_token_budget"]; ok {
		n, ok := aibudget.ParseJSONInt64(v)
		if !ok {
			errs["user_daily_token_budget"] = "Enter a whole number."
		} else {
			userTok = n
		}
	}
	if v, ok := body["monthly_peso_budget"]; ok {
		n, ok := aibudget.ParseJSONFloat(v)
		if !ok {
			errs["monthly_peso_budget"] = "Enter a number."
		} else {
			monthPeso = n
		}
	}
	if v, ok := body["daily_voice_seconds_budget"]; ok {
		n, ok := aibudget.ParseJSONInt64(v)
		if !ok {
			errs["daily_voice_seconds_budget"] = "Enter a whole number."
		} else {
			companyVoice = int(n)
		}
	}
	if v, ok := body["user_daily_voice_seconds_budget"]; ok {
		n, ok := aibudget.ParseJSONInt64(v)
		if !ok {
			errs["user_daily_voice_seconds_budget"] = "Enter a whole number."
		} else {
			userVoice = int(n)
		}
	}
	if len(errs) > 0 {
		return errs
	}
	return aibudget.ValidateStoredLimits(companyTok, userTok, monthPeso, companyVoice, userVoice)
}