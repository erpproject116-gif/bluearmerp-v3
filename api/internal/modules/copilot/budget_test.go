package copilot

import "testing"

func TestEffectiveLimitsNeverUnlimited(t *testing.T) {
	s := TenantSettings{}
	applyLimitDefaults(&s)
	if s.EffectiveDailyVoiceSeconds() != DefaultDailyVoiceSeconds {
		t.Fatal("voice company default")
	}
	if s.EffectiveUserDailyVoiceSeconds() != DefaultUserDailyVoiceSeconds {
		t.Fatal("voice user default")
	}
	if s.EffectiveDailyTokenBudget() != DefaultDailyTokenBudget {
		t.Fatal("token company default")
	}
	if s.EffectiveUserDailyTokenBudget() != DefaultUserDailyTokenBudget {
		t.Fatal("token user default")
	}
	if s.EffectiveMonthlyPesoBudget() != DefaultMonthlyPesoBudget {
		t.Fatal("peso default")
	}
}

func TestDefaultSettingsSafeFallback(t *testing.T) {
	s := defaultSettings()
	if !s.VoiceEnabled {
		t.Fatal("D1 voice on")
	}
	if s.LegacyBodyApproveEnabled {
		t.Fatal("S1.2 legacy approve off in safe defaults")
	}
	if s.MaskingLevel != "contacts" {
		t.Fatal("masking contacts")
	}
}
