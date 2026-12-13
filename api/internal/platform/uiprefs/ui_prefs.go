package uiprefs

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/supportaccess"
)

const maxBody = 1024

// Prefs are the signed-in user's own UI presentation flags.
type Prefs struct {
	SimpleViewEnabled    bool
	SimpleReportsEnabled bool
}

// Store reads and writes the signed-in user's own UI preference flags.
// Callers must pass the user id and tenant id from auth.FromContext only.
type Store interface {
	Get(ctx context.Context, userID, tenantID int64) (prefs Prefs, found bool, err error)
	Set(ctx context.Context, userID, tenantID int64, patch PrefsPatch) (prefs Prefs, found bool, err error)
}

// PrefsPatch holds optional fields for PATCH. At least one must be set by the handler.
type PrefsPatch struct {
	SimpleViewEnabled    *bool
	SimpleReportsEnabled *bool
}

type pgStore struct {
	pool *pgxpool.Pool
}

func (s pgStore) Get(ctx context.Context, userID, tenantID int64) (Prefs, bool, error) {
	var prefs Prefs
	err := s.pool.QueryRow(ctx, `
		select coalesce(simple_view_enabled, false),
		       coalesce(simple_reports_enabled, true)
		from public.users
		where id = $1 and tenant_id = $2`,
		userID, tenantID).Scan(&prefs.SimpleViewEnabled, &prefs.SimpleReportsEnabled)
	if errors.Is(err, pgx.ErrNoRows) {
		return Prefs{}, false, nil
	}
	if err != nil {
		return Prefs{}, false, err
	}
	return prefs, true, nil
}

func (s pgStore) Set(ctx context.Context, userID, tenantID int64, patch PrefsPatch) (Prefs, bool, error) {
	tag, err := s.pool.Exec(ctx, `
		update public.users
		set simple_view_enabled = coalesce($3, simple_view_enabled),
		    simple_reports_enabled = coalesce($4, simple_reports_enabled)
		where id = $1 and tenant_id = $2`,
		userID, tenantID, patch.SimpleViewEnabled, patch.SimpleReportsEnabled)
	if err != nil {
		return Prefs{}, false, err
	}
	if tag.RowsAffected() == 0 {
		return Prefs{}, false, nil
	}
	return s.Get(ctx, userID, tenantID)
}

type patchBody struct {
	SimpleViewEnabled    *bool `json:"simple_view_enabled"`
	SimpleReportsEnabled *bool `json:"simple_reports_enabled"`
}

func prefsJSON(p Prefs) map[string]any {
	return map[string]any{
		"simple_view_enabled":    p.SimpleViewEnabled,
		"simple_reports_enabled": p.SimpleReportsEnabled,
	}
}

func getUIPreferences(store Store) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Not authenticated.", "ERR_UNAUTHORIZED")
			return
		}
		if foreignIDQuery(r) {
			response.Validation(w, map[string]string{"query": "This preference is only for the signed-in user."})
			return
		}
		prefs, found, err := store.Get(r.Context(), tu.AppUserID, tu.TenantID)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Couldn't load preferences.", "ERR_INTERNAL")
			return
		}
		if !found {
			response.Err(w, http.StatusNotFound, "User not found.", "ERR_NOT_FOUND")
			return
		}
		response.OK(w, prefsJSON(prefs), "OK")
	}
}

func patchUIPreferences(store Store) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Not authenticated.", "ERR_UNAUTHORIZED")
			return
		}
		if tu.RolePreviewActive {
			response.Err(w, http.StatusForbidden, "Role preview is read-only. Exit preview to make changes.", "ERR_ROLE_PREVIEW_READ_ONLY")
			return
		}
		if tu.SupportSessionID > 0 && supportaccess.NormalizeMode(tu.SupportAccessMode) == supportaccess.ModeReadOnly {
			response.Err(w, http.StatusForbidden, "Support session is read-only.", "ERR_SUPPORT_READ_ONLY")
			return
		}
		if foreignIDQuery(r) {
			response.Validation(w, map[string]string{"query": "This preference is only for the signed-in user."})
			return
		}
		r.Body = http.MaxBytesReader(w, r.Body, maxBody)
		dec := json.NewDecoder(r.Body)
		dec.DisallowUnknownFields()
		var body patchBody
		if err := dec.Decode(&body); err != nil {
			response.Validation(w, map[string]string{"body": "Send simple_view_enabled and/or simple_reports_enabled."})
			return
		}
		if err := dec.Decode(&struct{}{}); err != io.EOF {
			response.Validation(w, map[string]string{"body": "Send simple_view_enabled and/or simple_reports_enabled."})
			return
		}
		if body.SimpleViewEnabled == nil && body.SimpleReportsEnabled == nil {
			response.Validation(w, map[string]string{"body": "Send simple_view_enabled and/or simple_reports_enabled."})
			return
		}
		prefs, found, err := store.Set(r.Context(), tu.AppUserID, tu.TenantID, PrefsPatch{
			SimpleViewEnabled:    body.SimpleViewEnabled,
			SimpleReportsEnabled: body.SimpleReportsEnabled,
		})
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Couldn't save preferences.", "ERR_INTERNAL")
			return
		}
		if !found {
			response.Err(w, http.StatusNotFound, "User not found.", "ERR_NOT_FOUND")
			return
		}
		response.OK(w, prefsJSON(prefs), "Saved.")
	}
}

func foreignIDQuery(r *http.Request) bool {
	q := r.URL.Query()
	for _, key := range []string{"user_id", "tenant_id", "id"} {
		if strings.TrimSpace(q.Get(key)) != "" {
			return true
		}
	}
	return false
}
