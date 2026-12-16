package copilot

import (
	"context"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// TenantSettings holds per-company Baiko controls (Phase 0).
type TenantSettings struct {
	Enabled                      bool
	AllowedRoleCodes             []string
	MaskingLevel                 string // off | contacts | names
	RetentionDays                int
	DailyTokenBudget             *int64
	OpenAICompatEnabled          bool
	ProactiveBriefingEnabled     bool
	VoiceEnabled                 bool
	DailyVoiceSecondsBudget      *int
	UserDailyVoiceSecondsBudget  *int
	LegacyBodyApproveEnabled     bool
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
	return TenantSettings{
		Enabled:                  true,
		AllowedRoleCodes:         nil,
		MaskingLevel:             "contacts",
		RetentionDays:            180,
		OpenAICompatEnabled:      false,
		VoiceEnabled:             true,
		LegacyBodyApproveEnabled: true,
	}
}

// LoadSettings returns tenant Baiko settings (60s cache). Missing row → defaults.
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
	var dailyVoice *int
	var userDailyVoice *int
	err := pool.QueryRow(ctx, `
		select enabled,
		  coalesce(allowed_role_codes, '{}'),
		  masking_level,
		  retention_days,
		  daily_token_budget,
		  openai_compat_enabled,
		  proactive_briefing_enabled,
		  voice_enabled,
		  daily_voice_seconds_budget,
		  user_daily_voice_seconds_budget,
		  legacy_body_approve_enabled
		from public.copilot_settings
		where tenant_id = $1`, tenantID).Scan(
		&s.Enabled, &allowed, &s.MaskingLevel, &s.RetentionDays, &dailyBudget,
		&s.OpenAICompatEnabled, &s.ProactiveBriefingEnabled, &s.VoiceEnabled,
		&dailyVoice, &userDailyVoice, &s.LegacyBodyApproveEnabled,
	)
	if err != nil {
		if err != pgx.ErrNoRows {
			// Table may not exist yet before migrate; keep defaults.
		}
		s = defaultSettings()
	} else {
		s.AllowedRoleCodes = allowed
		s.DailyTokenBudget = dailyBudget
		s.DailyVoiceSecondsBudget = dailyVoice
		s.UserDailyVoiceSecondsBudget = userDailyVoice
		if s.MaskingLevel == "" {
			s.MaskingLevel = "contacts"
		}
		if s.RetentionDays < 30 {
			s.RetentionDays = 180
		}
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
