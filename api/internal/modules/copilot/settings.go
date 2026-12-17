package copilot

import (
	"context"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// D5 provisional defaults (NULL never means unlimited).
const (
	DefaultDailyVoiceSeconds     = 1800
	DefaultUserDailyVoiceSeconds = 300
	DefaultDailyTokenBudget      = int64(500_000)
	DefaultUserDailyTokenBudget  = int64(100_000)
	DefaultMonthlyPesoBudget     = 500.0
)

// TenantSettings holds per-company Baiko controls (Phase 0).
type TenantSettings struct {
	Enabled                     bool
	AllowedRoleCodes            []string
	MaskingLevel                string // off | contacts | names
	RetentionDays               int
	DailyTokenBudget            *int64
	UserDailyTokenBudget        *int64
	MonthlyPesoBudget           *float64
	OpenAICompatEnabled         bool
	ProactiveBriefingEnabled    bool
	VoiceEnabled                bool
	DailyVoiceSecondsBudget     *int
	UserDailyVoiceSecondsBudget *int
	LegacyBodyApproveEnabled    bool
}

var (
	settingsCache   = map[int64]cachedSettings{}
	settingsCacheMu sync.Mutex
)

type cachedSettings struct {
	at    time.Time
	value TenantSettings
}

func defaultSettings() TenantSettings {
	dv := DefaultDailyVoiceSeconds
	uv := DefaultUserDailyVoiceSeconds
	dt := DefaultDailyTokenBudget
	ut := DefaultUserDailyTokenBudget
	mp := DefaultMonthlyPesoBudget
	return TenantSettings{
		Enabled:                     true,
		AllowedRoleCodes:            nil,
		MaskingLevel:                "contacts",
		RetentionDays:               180,
		OpenAICompatEnabled:         false,
		VoiceEnabled:                true, // D1: on; recording only on mic press
		LegacyBodyApproveEnabled:    false, // safe fallback (S1.2); seeded rows may still be true until S2.9
		DailyVoiceSecondsBudget:     &dv,
		UserDailyVoiceSecondsBudget: &uv,
		DailyTokenBudget:            &dt,
		UserDailyTokenBudget:        &ut,
		MonthlyPesoBudget:           &mp,
	}
}

func applyLimitDefaults(s *TenantSettings) {
	if s.MaskingLevel == "" {
		s.MaskingLevel = "contacts"
	}
	if s.RetentionDays < 30 {
		s.RetentionDays = 180
	}
	if s.DailyVoiceSecondsBudget == nil {
		v := DefaultDailyVoiceSeconds
		s.DailyVoiceSecondsBudget = &v
	}
	if s.UserDailyVoiceSecondsBudget == nil {
		v := DefaultUserDailyVoiceSeconds
		s.UserDailyVoiceSecondsBudget = &v
	}
	if s.DailyTokenBudget == nil {
		v := DefaultDailyTokenBudget
		s.DailyTokenBudget = &v
	}
	if s.UserDailyTokenBudget == nil {
		v := DefaultUserDailyTokenBudget
		s.UserDailyTokenBudget = &v
	}
	if s.MonthlyPesoBudget == nil {
		v := DefaultMonthlyPesoBudget
		s.MonthlyPesoBudget = &v
	}
}

// EffectiveDailyVoiceSeconds returns the company voice budget (never unlimited).
func (s TenantSettings) EffectiveDailyVoiceSeconds() int {
	if s.DailyVoiceSecondsBudget == nil || *s.DailyVoiceSecondsBudget <= 0 {
		return DefaultDailyVoiceSeconds
	}
	return *s.DailyVoiceSecondsBudget
}

// EffectiveUserDailyVoiceSeconds returns the per-user voice budget (never unlimited).
func (s TenantSettings) EffectiveUserDailyVoiceSeconds() int {
	if s.UserDailyVoiceSecondsBudget == nil || *s.UserDailyVoiceSecondsBudget <= 0 {
		return DefaultUserDailyVoiceSeconds
	}
	return *s.UserDailyVoiceSecondsBudget
}

// EffectiveDailyTokenBudget returns the company token budget (never unlimited).
func (s TenantSettings) EffectiveDailyTokenBudget() int64 {
	if s.DailyTokenBudget == nil || *s.DailyTokenBudget <= 0 {
		return DefaultDailyTokenBudget
	}
	return *s.DailyTokenBudget
}

// EffectiveUserDailyTokenBudget returns the per-user token budget (never unlimited).
func (s TenantSettings) EffectiveUserDailyTokenBudget() int64 {
	if s.UserDailyTokenBudget == nil || *s.UserDailyTokenBudget <= 0 {
		return DefaultUserDailyTokenBudget
	}
	return *s.UserDailyTokenBudget
}

// EffectiveMonthlyPesoBudget returns the company monthly ₱ budget (never unlimited).
func (s TenantSettings) EffectiveMonthlyPesoBudget() float64 {
	if s.MonthlyPesoBudget == nil || *s.MonthlyPesoBudget <= 0 {
		return DefaultMonthlyPesoBudget
	}
	return *s.MonthlyPesoBudget
}

// LoadSettings returns tenant Baiko settings (60s cache on success only).
// Missing row or DB error → safe defaults (not cached on DB error).
func LoadSettings(ctx context.Context, pool *pgxpool.Pool, tenantID int64) TenantSettings {
	if tenantID <= 0 || pool == nil {
		return defaultSettings()
	}
	settingsCacheMu.Lock()
	if c, ok := settingsCache[tenantID]; ok && time.Since(c.at) < 60*time.Second {
		settingsCacheMu.Unlock()
		return c.value
	}
	settingsCacheMu.Unlock()

	s := defaultSettings()
	var allowed []string
	var dailyBudget *int64
	var userDailyBudget *int64
	var monthlyPeso *float64
	var dailyVoice *int
	var userDailyVoice *int
	err := pool.QueryRow(ctx, `
		select enabled,
		  coalesce(allowed_role_codes, '{}'),
		  masking_level,
		  retention_days,
		  daily_token_budget,
		  user_daily_token_budget,
		  monthly_peso_budget,
		  openai_compat_enabled,
		  proactive_briefing_enabled,
		  voice_enabled,
		  daily_voice_seconds_budget,
		  user_daily_voice_seconds_budget,
		  legacy_body_approve_enabled
		from public.copilot_settings
		where tenant_id = $1`, tenantID).Scan(
		&s.Enabled, &allowed, &s.MaskingLevel, &s.RetentionDays, &dailyBudget, &userDailyBudget, &monthlyPeso,
		&s.OpenAICompatEnabled, &s.ProactiveBriefingEnabled, &s.VoiceEnabled,
		&dailyVoice, &userDailyVoice, &s.LegacyBodyApproveEnabled,
	)
	if err != nil {
		if err != pgx.ErrNoRows {
			// DB error: safe defaults, do not cache (S1.2).
			return defaultSettings()
		}
		// Missing row: safe defaults, cache briefly so we don't hammer the DB.
		s = defaultSettings()
	} else {
		s.AllowedRoleCodes = allowed
		s.DailyTokenBudget = dailyBudget
		s.UserDailyTokenBudget = userDailyBudget
		s.MonthlyPesoBudget = monthlyPeso
		s.DailyVoiceSecondsBudget = dailyVoice
		s.UserDailyVoiceSecondsBudget = userDailyVoice
		applyLimitDefaults(&s)
	}

	settingsCacheMu.Lock()
	settingsCache[tenantID] = cachedSettings{at: time.Now(), value: s}
	settingsCacheMu.Unlock()
	return s
}

// InvalidateSettingsCache drops cached settings for a tenant (after admin patch).
func InvalidateSettingsCache(tenantID int64) {
	settingsCacheMu.Lock()
	delete(settingsCache, tenantID)
	settingsCacheMu.Unlock()
}
