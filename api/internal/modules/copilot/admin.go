package copilot

import (
	"encoding/csv"
	"encoding/json"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

func requireBaikoAdmin(w http.ResponseWriter, tu auth.TenantUser) bool {
	if tu.IsTenantOwner || tu.HasPermission("user_management.users", auth.AccessWrite) || tu.HasPermission("user_management.users", auth.AccessRead) {
		return true
	}
	response.Err(w, http.StatusForbidden, "Admin access required.", "ERR_FORBIDDEN")
	return false
}

func requireBaikoAdminWrite(w http.ResponseWriter, tu auth.TenantUser) bool {
	if tu.IsTenantOwner || tu.HasPermission("user_management.users", auth.AccessWrite) {
		return true
	}
	response.Err(w, http.StatusForbidden, "Admin write access required.", "ERR_FORBIDDEN")
	return false
}

func getAdminSettings(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireBaikoAdmin(w, tu) {
			return
		}
		s := LoadSettings(r.Context(), pool, tu.TenantID)
		writeOK(w, map[string]any{
			"enabled":                        s.Enabled,
			"masking_level":                  s.MaskingLevel,
			"retention_days":                 s.RetentionDays,
			"openai_compat_enabled":          s.OpenAICompatEnabled,
			"proactive_briefing_enabled":     s.ProactiveBriefingEnabled,
			"voice_enabled":                  s.VoiceEnabled,
			"daily_token_budget":             s.EffectiveDailyTokenBudget(),
			"user_daily_token_budget":        s.EffectiveUserDailyTokenBudget(),
			"monthly_peso_budget":            s.EffectiveMonthlyPesoBudget(),
			"daily_voice_seconds_budget":     s.EffectiveDailyVoiceSeconds(),
			"user_daily_voice_seconds_budget": s.EffectiveUserDailyVoiceSeconds(),
			"legacy_body_approve_enabled":    s.LegacyBodyApproveEnabled,
		}, "OK")
	}
}

func patchAdminSettings(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireBaikoAdminWrite(w, tu) {
			return
		}
		var body map[string]any
		dec := json.NewDecoder(r.Body)
		dec.DisallowUnknownFields()
		if err := dec.Decode(&body); err != nil {
			response.Validation(w, map[string]string{"body": "Invalid JSON."})
			return
		}
		current := LoadSettings(r.Context(), pool, tu.TenantID)
		if limitErrs := validateAdminBudgetPatch(body, current); len(limitErrs) > 0 {
			response.Validation(w, limitErrs)
			return
		}
		// Learning code must never write budgets/safety via feedback paths — this is the only admin write.
		_, err := pool.Exec(r.Context(), `
			insert into public.copilot_settings (
			  tenant_id, enabled, masking_level, retention_days, openai_compat_enabled,
			  proactive_briefing_enabled, voice_enabled,
			  daily_token_budget, user_daily_token_budget, monthly_peso_budget,
			  daily_voice_seconds_budget, user_daily_voice_seconds_budget,
			  updated_by_user_id, updated_at
			) values (
			  $1,
			  coalesce(($2::jsonb->>'enabled')::boolean, true),
			  coalesce(nullif($2::jsonb->>'masking_level',''), 'contacts'),
			  coalesce(($2::jsonb->>'retention_days')::int, 180),
			  coalesce(($2::jsonb->>'openai_compat_enabled')::boolean, false),
			  coalesce(($2::jsonb->>'proactive_briefing_enabled')::boolean, false),
			  coalesce(($2::jsonb->>'voice_enabled')::boolean, true),
			  ($2::jsonb->>'daily_token_budget')::bigint,
			  ($2::jsonb->>'user_daily_token_budget')::bigint,
			  ($2::jsonb->>'monthly_peso_budget')::numeric,
			  ($2::jsonb->>'daily_voice_seconds_budget')::int,
			  ($2::jsonb->>'user_daily_voice_seconds_budget')::int,
			  $3, now()
			)
			on conflict (tenant_id) do update set
			  enabled = coalesce(($2::jsonb->>'enabled')::boolean, public.copilot_settings.enabled),
			  masking_level = coalesce(nullif($2::jsonb->>'masking_level',''), public.copilot_settings.masking_level),
			  retention_days = coalesce(($2::jsonb->>'retention_days')::int, public.copilot_settings.retention_days),
			  openai_compat_enabled = coalesce(($2::jsonb->>'openai_compat_enabled')::boolean, public.copilot_settings.openai_compat_enabled),
			  proactive_briefing_enabled = coalesce(($2::jsonb->>'proactive_briefing_enabled')::boolean, public.copilot_settings.proactive_briefing_enabled),
			  voice_enabled = coalesce(($2::jsonb->>'voice_enabled')::boolean, public.copilot_settings.voice_enabled),
			  daily_token_budget = coalesce(($2::jsonb->>'daily_token_budget')::bigint, public.copilot_settings.daily_token_budget),
			  user_daily_token_budget = coalesce(($2::jsonb->>'user_daily_token_budget')::bigint, public.copilot_settings.user_daily_token_budget),
			  monthly_peso_budget = coalesce(($2::jsonb->>'monthly_peso_budget')::numeric, public.copilot_settings.monthly_peso_budget),
			  daily_voice_seconds_budget = coalesce(($2::jsonb->>'daily_voice_seconds_budget')::int, public.copilot_settings.daily_voice_seconds_budget),
			  user_daily_voice_seconds_budget = coalesce(($2::jsonb->>'user_daily_voice_seconds_budget')::int, public.copilot_settings.user_daily_voice_seconds_budget),
			  updated_by_user_id = $3,
			  updated_at = now()`,
			tu.TenantID, mustJSON(body), tu.AppUserID)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Could not save settings.", "ERR_INTERNAL")
			return
		}
		InvalidateSettingsCache(tu.TenantID)
		_, _ = pool.Exec(r.Context(), `
			insert into public.copilot_action_audits (tenant_id, user_id, action_type, draft, decision, reason)
			values ($1, $2, 'admin_settings_patch', '{}'::jsonb, 'approved', 'Baiko settings updated')`,
			tu.TenantID, tu.AppUserID)
		writeOK(w, map[string]any{"saved": true}, "Settings saved.")
	}
}

func mustJSON(v any) []byte {
	b, _ := json.Marshal(v)
	return b
}

func getAdminUsage(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireBaikoAdmin(w, tu) {
			return
		}
		days := 14
		if v := strings.TrimSpace(r.URL.Query().Get("days")); v != "" {
			if n, err := strconv.Atoi(v); err == nil && n > 0 && n <= 90 {
				days = n
			}
		}
		tokenRows, _ := pool.Query(r.Context(), `
			select usage_date::text, coalesce(sum(prompt_tokens+completion_tokens),0)::bigint,
			  coalesce(sum(est_cost_php),0)::float8
			from public.copilot_usage_daily
			where tenant_id = $1 and usage_date >= ((now() at time zone 'Asia/Manila')::date - $2::int)
			group by usage_date order by usage_date desc`, tu.TenantID, days)
		tokens := []map[string]any{}
		if tokenRows != nil {
			defer tokenRows.Close()
			for tokenRows.Next() {
				var d string
				var tok int64
				var peso float64
				if tokenRows.Scan(&d, &tok, &peso) == nil {
					tokens = append(tokens, map[string]any{"date": d, "tokens": tok, "peso": peso})
				}
			}
		}
		voice := []map[string]any{}
		voiceLoadErr := ""
		voiceRows, verr := pool.Query(r.Context(), `
			select (created_at at time zone 'Asia/Manila')::date::text, coalesce(sum(seconds),0)::bigint
			from public.copilot_voice_usage
			where tenant_id = $1
			  and (created_at at time zone 'Asia/Manila')::date >= ((now() at time zone 'Asia/Manila')::date - $2::int)
			group by 1 order by 1 desc`, tu.TenantID, days)
		if verr != nil {
			log.Printf("copilot admin usage voice: %v", verr)
			voiceLoadErr = "Couldn't load voice usage."
		} else {
			defer voiceRows.Close()
			for voiceRows.Next() {
				var d string
				var sec int64
				if err := voiceRows.Scan(&d, &sec); err != nil {
					log.Printf("copilot admin usage voice scan: %v", err)
					voiceLoadErr = "Couldn't load voice usage."
					voice = nil
					break
				}
				voice = append(voice, map[string]any{"date": d, "seconds": sec})
			}
			if err := voiceRows.Err(); err != nil {
				log.Printf("copilot admin usage voice rows: %v", err)
				voiceLoadErr = "Couldn't load voice usage."
			}
		}
		alertRows, _ := pool.Query(r.Context(), `
			select kind, period_key, created_at::text
			from public.copilot_budget_alerts
			where tenant_id = $1
			order by created_at desc limit 20`, tu.TenantID)
		alerts := []map[string]any{}
		if alertRows != nil {
			defer alertRows.Close()
			for alertRows.Next() {
				var kind, period, at string
				if alertRows.Scan(&kind, &period, &at) == nil {
					alerts = append(alerts, map[string]any{"kind": kind, "period": period, "at": at})
				}
			}
		}
		s := LoadSettings(r.Context(), pool, tu.TenantID)
		writeOK(w, map[string]any{
			"tokens_by_day":    tokens,
			"voice_by_day":     voice,
			"voice_load_error": voiceLoadErr,
			"alerts":           alerts,
			"budgets": map[string]any{
				"daily_tokens":        s.EffectiveDailyTokenBudget(),
				"user_daily_tokens":   s.EffectiveUserDailyTokenBudget(),
				"monthly_peso":        s.EffectiveMonthlyPesoBudget(),
				"daily_voice_seconds": s.EffectiveDailyVoiceSeconds(),
				"user_daily_voice":    s.EffectiveUserDailyVoiceSeconds(),
			},
		}, "OK")
	}
}

func getAdminFeedback(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireBaikoAdmin(w, tu) {
			return
		}
		status := strings.TrimSpace(r.URL.Query().Get("status"))
		if status == "" {
			status = "new"
		}
		rows, err := pool.Query(r.Context(), `
			select id, coalesce(run_id,0), coalesce(draft_id::text,''), vote,
			  coalesce(reason_code,''), coalesce(correction,''), review_status,
			  created_at::text
			from public.copilot_feedback
			where tenant_id = $1 and ($2 = '' or review_status = $2)
			order by created_at desc limit 100`, tu.TenantID, status)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Could not load Baiko feedback.", "ERR_INTERNAL")
			return
		}
		defer rows.Close()
		out := []map[string]any{}
		for rows.Next() {
			var id, runID int64
			var draftID, vote, reason, corr, st, at string
			if rows.Scan(&id, &runID, &draftID, &vote, &reason, &corr, &st, &at) == nil {
				out = append(out, map[string]any{
					"id": id, "run_id": runID, "draft_id": draftID, "vote": vote,
					"reason_code": reason, "correction": corr, "review_status": st, "created_at": at,
				})
			}
		}
		writeOK(w, map[string]any{"items": out}, "OK")
	}
}

func patchAdminFeedback(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireBaikoAdminWrite(w, tu) {
			return
		}
		id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
		var body struct {
			ReviewStatus string `json:"review_status"`
		}
		if json.NewDecoder(r.Body).Decode(&body) != nil {
			response.Validation(w, map[string]string{"body": "Invalid JSON."})
			return
		}
		st := strings.ToLower(strings.TrimSpace(body.ReviewStatus))
		if st != "reviewed" && st != "actioned" && st != "ignored" && st != "new" {
			response.Validation(w, map[string]string{"review_status": "Invalid status."})
			return
		}
		ct, err := pool.Exec(r.Context(), `
			update public.copilot_feedback set review_status = $3
			where id = $1 and tenant_id = $2`, id, tu.TenantID, st)
		if err != nil || ct.RowsAffected() == 0 {
			response.Err(w, http.StatusNotFound, "Feedback not found.", "ERR_NOT_FOUND")
			return
		}
		writeOK(w, map[string]any{"id": id, "review_status": st}, "Updated.")
	}
}

func getAdminAuditCSV(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireBaikoAdmin(w, tu) {
			return
		}
		rows, err := pool.Query(r.Context(), `
			select coalesce(action_type,''), coalesce(decision,''), coalesce(reason,''), created_at::text
			from public.copilot_action_audits
			where tenant_id = $1
			order by created_at desc limit 1000`, tu.TenantID)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Could not export audit.", "ERR_INTERNAL")
			return
		}
		defer rows.Close()
		w.Header().Set("Content-Type", "text/csv; charset=utf-8")
		w.Header().Set("Content-Disposition", "attachment; filename=baiko-audit.csv")
		cw := csv.NewWriter(w)
		_ = cw.Write([]string{"action_type", "decision", "reason", "created_at"})
		for rows.Next() {
			var a, d, reason, at string
			if rows.Scan(&a, &d, &reason, &at) == nil {
				_ = cw.Write([]string{a, d, reason, at})
			}
		}
		cw.Flush()
	}
}

func getMonthlyProgress(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireBaikoAdmin(w, tu) {
			return
		}
		var downs, ups, drafts int64
		_ = pool.QueryRow(r.Context(), `
			select
			  coalesce(sum(case when vote='down' then 1 else 0 end),0),
			  coalesce(sum(case when vote='up' then 1 else 0 end),0)
			from public.copilot_feedback
			where tenant_id = $1 and created_at >= date_trunc('month', now() at time zone 'Asia/Manila')`,
			tu.TenantID).Scan(&downs, &ups)
		_ = pool.QueryRow(r.Context(), `
			select count(*) from public.copilot_action_drafts
			where tenant_id = $1 and created_at >= date_trunc('month', now() at time zone 'Asia/Manila')`,
			tu.TenantID).Scan(&drafts)
		writeOK(w, map[string]any{
			"month":            time.Now().In(time.FixedZone("Asia/Manila", 8*3600)).Format("2006-01"),
			"thumbs_up":        ups,
			"thumbs_down":      downs,
			"drafts_created":   drafts,
			"clarifying_note":  "Clarifying rate tracked via ask_user tool steps when run steps exist.",
			"report_only":      true,
		}, "OK")
	}
}
