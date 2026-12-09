package sampledata

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"sync"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/config"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

// RegisterRoutes mounts reversible sample data under /settings/sample-data.
func RegisterRoutes(r chi.Router, pool *pgxpool.Pool, cfg config.Config) {
	svc := &Service{Pool: pool, Cfg: cfg}
	r.Route("/settings/sample-data", func(sr chi.Router) {
		sr.With(auth.RequirePermission("settings.sample_data", auth.AccessRead)).Get("/status", getStatus(svc))
		sr.With(auth.RequirePermission("settings.sample_data", auth.AccessWrite)).Post("/load", postLoad(svc))
		sr.With(auth.RequirePermission("settings.sample_data", auth.AccessWrite)).Post("/remove", postRemove(svc))
	})
}

var tenantJobMu sync.Map

func postLoad(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !svc.Enabled() {
			response.Err(w, http.StatusNotFound, "Sample data engine is not enabled.", "ERR_NOT_FOUND")
			return
		}
		tu, _ := auth.FromContext(r.Context())
		key := strings.TrimSpace(r.Header.Get("Idempotency-Key"))
		if key == "" {
			response.Validation(w, map[string]string{"Idempotency-Key": "Required."})
			return
		}
		var body struct {
			Tier string `json:"tier"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		if strings.TrimSpace(body.Tier) == "" {
			body.Tier = "standard"
		}
		if _, loaded := tenantJobMu.LoadOrStore(tu.TenantID, true); loaded {
			response.Err(w, http.StatusConflict, "Sample data load or remove is already running.", "ERR_CONFLICT")
			return
		}
		go func(actor auth.TenantUser, idempotencyKey, tier string) {
			defer tenantJobMu.Delete(actor.TenantID)
			_, _ = svc.Load(context.Background(), actor, idempotencyKey, tier)
		}(tu, key, body.Tier)
		response.JSON(w, http.StatusAccepted, response.Envelope{
			Success: true, Message: "Sample data load started.", Data: map[string]any{"accepted": true},
		})
	}
}

func postRemove(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !svc.Enabled() {
			response.Err(w, http.StatusNotFound, "Sample data engine is not enabled.", "ERR_NOT_FOUND")
			return
		}
		tu, _ := auth.FromContext(r.Context())
		if strings.TrimSpace(r.Header.Get("Idempotency-Key")) == "" {
			response.Validation(w, map[string]string{"Idempotency-Key": "Required."})
			return
		}
		if _, loaded := tenantJobMu.LoadOrStore(tu.TenantID, true); loaded {
			response.Err(w, http.StatusConflict, "Sample data load or remove is already running.", "ERR_CONFLICT")
			return
		}
		go func(actor auth.TenantUser) {
			defer tenantJobMu.Delete(actor.TenantID)
			_ = svc.Remove(context.Background(), actor)
		}(tu)
		response.JSON(w, http.StatusAccepted, response.Envelope{
			Success: true, Message: "Sample data remove started.", Data: map[string]any{"accepted": true},
		})
	}
}

func getStatus(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !svc.Enabled() {
			response.Err(w, http.StatusNotFound, "Sample data engine is not enabled.", "ERR_NOT_FOUND")
			return
		}
		tu, _ := auth.FromContext(r.Context())
		st, err := svc.Status(r.Context(), tu)
		if mapSvcErr(w, err) {
			return
		}
		response.OK(w, st, "")
	}
}

func mapSvcErr(w http.ResponseWriter, err error) bool {
	if err == nil {
		return false
	}
	switch {
	case err == errEngineDisabled:
		response.Err(w, http.StatusNotFound, err.Error(), "ERR_NOT_FOUND")
	case err == errForbidden:
		response.Err(w, http.StatusForbidden, "Forbidden.", "ERR_FORBIDDEN")
	case err == errActiveBatch:
		response.Err(w, http.StatusConflict, err.Error(), "ERR_CONFLICT")
	case err == errNoBatch, err == errInvalidTier, err == errIdempotencyKey:
		response.Err(w, http.StatusBadRequest, err.Error(), "ERR_VALIDATION")
	case err == errReservedTenant:
		response.Err(w, http.StatusBadRequest, err.Error(), "ERR_VALIDATION")
	default:
		var blocked blockedRefError
		if errors.As(err, &blocked) {
			response.Err(w, http.StatusBadRequest, err.Error(), "ERR_VALIDATION")
			return true
		}
		response.Err(w, http.StatusInternalServerError, "Sample data operation failed.", "ERR_INTERNAL")
	}
	return true
}