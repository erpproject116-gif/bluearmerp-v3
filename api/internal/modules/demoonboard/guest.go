package demoonboard

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/ratelimit"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/supabaseadmin"
)

type guestStatusResponse struct {
	Enabled            bool   `json:"guest_demo_enabled"`
	SessionMode        string `json:"session_mode"`
	TurnstileRequired  bool   `json:"turnstile_required"`
}

func (s *service) getGuestStatus(w http.ResponseWriter, r *http.Request) {
	response.OK(w, guestStatusResponse{
		Enabled:           s.cfg.GuestDemoEnabled,
		SessionMode:       s.cfg.GuestSessionMode,
		TurnstileRequired: strings.TrimSpace(s.cfg.TurnstileSecretKey) != "",
	}, "OK")
}

type guestClaimRequest struct {
	TurnstileToken string `json:"turnstile_token"`
}

func (s *service) postGuest(w http.ResponseWriter, r *http.Request) {
	if !s.cfg.GuestDemoEnabled {
		response.Err(w, http.StatusServiceUnavailable, "Guest demo is not enabled.", "ERR_UNAVAILABLE")
		return
	}

	ip := ratelimit.ClientIP(r)
	if !guestClaimAllowed(ip, s.cfg.GuestPoolGlobalCapHr) {
		response.Err(w, http.StatusTooManyRequests,
			"Too many practice-store attempts. Try again later or use the email demo.",
			"ERR_RATE_LIMITED")
		return
	}

	var body guestClaimRequest
	_ = json.NewDecoder(r.Body).Decode(&body)

	// When TURNSTILE_SECRET_KEY is unset, status reports turnstile_required=false and the web
	// skips the widget. Allow claims in that mode (rate limits still apply). Set real Turnstile
	// keys in production when you want captcha enforced.
	if strings.TrimSpace(s.cfg.TurnstileSecretKey) != "" {
		ok, err := verifyTurnstile(s.cfg.TurnstileSecretKey, body.TurnstileToken, ip)
		if err != nil {
			switch {
			case errors.Is(err, errTurnstileMissing), errors.Is(err, errTurnstileFailed):
				response.Err(w, http.StatusBadRequest, "Captcha verification failed.", "ERR_CAPTCHA")
			case errors.Is(err, errTurnstileNotConfigured):
				response.Err(w, http.StatusServiceUnavailable, "Captcha is not configured.", "ERR_UNAVAILABLE")
			default:
				response.Err(w, http.StatusBadGateway, "Captcha verification error.", "ERR_CAPTCHA")
			}
			return
		}
		if !ok {
			response.Err(w, http.StatusBadRequest, "Captcha verification failed.", "ERR_CAPTCHA")
			return
		}
	}

	ctx := r.Context()
	anchor := manilaToday()

	var (
		authUserID string
		email      string
		fullName   = "Guest"
		tokens     supabaseadmin.SessionTokens
	)

	switch s.cfg.GuestSessionMode {
	case "anonymous":
		token := bearer(r)
		if token == "" || s.validator == nil {
			response.Err(w, http.StatusUnauthorized, "Sign in anonymously first.", "ERR_UNAUTHORIZED")
			return
		}
		claims, err := s.validator.Parse(token)
		if err != nil || claims.Sub == "" {
			response.Err(w, http.StatusUnauthorized, "Invalid token.", "ERR_UNAUTHORIZED")
			return
		}
		authUserID = claims.Sub
		if e := strings.TrimSpace(claims.Email); e != "" {
			email = strings.ToLower(e)
		} else {
			email = authUserID + "@anonymous.guest.demo.example"
		}
	default: // server
		uid, guestEmail, password, err := supabaseadmin.CreateGuestAuthUser(ctx)
		if err != nil {
			logGuestMetric("guest_auth_create_failed", map[string]any{"ip": ip, "err": err.Error()})
			response.Err(w, http.StatusServiceUnavailable, "Could not start practice session.", "ERR_UNAVAILABLE")
			return
		}
		authUserID = uid
		email = guestEmail
		tokens, err = supabaseadmin.SignInWithPassword(ctx, email, password)
		if err != nil {
			logGuestMetric("guest_auth_signin_failed", map[string]any{"ip": ip, "err": err.Error()})
			_ = supabaseadmin.DeleteAuthUser(ctx, authUserID)
			response.Err(w, http.StatusServiceUnavailable, "Could not start practice session.", "ERR_UNAVAILABLE")
			return
		}
		tokens.UserID = authUserID
	}

	claimed, err := s.claimReadyGuestTenant(ctx, anchor, authUserID, email, fullName)
	if errors.Is(err, errGuestPoolEmpty) {
		// Cron refill may be down, or Manila midnight wiped yesterday's ready rows.
		// Warm one store now so "Try it now" still works (rate limits still apply).
		logGuestMetric("pool_empty_warming", map[string]any{"ip": ip})
		if warmErr := s.warmOneGuestPoolTenant(ctx, s.cfg.GuestPoolIndustry, anchor); warmErr != nil {
			logGuestMetric("pool_empty_warm_failed", map[string]any{"ip": ip, "err": warmErr.Error()})
			logGuestMetric("pool_empty", map[string]any{"ip": ip})
			if s.cfg.GuestSessionMode == "server" {
				_ = supabaseadmin.DeleteAuthUser(ctx, authUserID)
			}
			response.OK(w, map[string]any{
				"pool_empty": true,
				"message":    "All practice stores are busy. Try again in a minute, or use your email.",
				"fallback":   "/demo",
			}, "Pool empty.")
			return
		}
		claimed, err = s.claimReadyGuestTenant(ctx, anchor, authUserID, email, fullName)
	}
	if err != nil {
		if s.cfg.GuestSessionMode == "server" {
			_ = supabaseadmin.DeleteAuthUser(ctx, authUserID)
		}
		if errors.Is(err, errGuestPoolEmpty) {
			logGuestMetric("pool_empty", map[string]any{"ip": ip})
			response.OK(w, map[string]any{
				"pool_empty": true,
				"message":    "All practice stores are busy. Try again in a minute, or use your email.",
				"fallback":   "/demo",
			}, "Pool empty.")
			return
		}
		logGuestMetric("guest_claim_failed", map[string]any{"ip": ip, "err": err.Error()})
		response.Err(w, http.StatusInternalServerError, "Could not open practice store.", "ERR_INTERNAL")
		return
	}

	logGuestMetric("guest_claimed", map[string]any{
		"tenant_id": claimed.TenantID, "ip": ip, "session_mode": s.cfg.GuestSessionMode,
	})

	out := map[string]any{
		"tenant_id":     claimed.TenantID,
		"company_code":  claimed.CompanyCode,
		"redirect":      "/app/dashboard",
		"session_mode":  s.cfg.GuestSessionMode,
	}
	if tokens.AccessToken != "" {
		out["session"] = map[string]any{
			"access_token":  tokens.AccessToken,
			"refresh_token": tokens.RefreshToken,
			"expires_in":    tokens.ExpiresIn,
			"token_type":    tokens.TokenType,
		}
	}
	response.OK(w, out, "Practice store ready.")
}