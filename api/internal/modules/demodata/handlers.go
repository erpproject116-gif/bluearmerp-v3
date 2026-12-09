package demodata

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/audit"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/config"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

// RegisterRoutes mounts demo data management under /settings/demo-data.
func RegisterRoutes(r chi.Router, pool *pgxpool.Pool, cfg config.Config) {
	r.Route("/settings/demo-data", func(sr chi.Router) {
		sr.With(auth.RequirePermission("settings.demo_data", auth.AccessRead)).Get("/", getStatus(pool))
		sr.With(auth.RequirePermission("settings.demo_data", auth.AccessWrite)).Post("/purge", postPurge(pool, cfg))
		sr.With(auth.RequirePermission("settings.demo_data", auth.AccessWrite)).Post("/populate", postPopulate(pool, cfg))
	})
}

func getStatus(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Not authenticated.", "ERR_UNAUTHORIZED")
			return
		}
		canManage := tu.HasPermission("settings.demo_data", auth.AccessWrite) ||
			tu.IsPlatformSuperadmin || tu.IsTenantOwner
		payload, err := loadStatus(r.Context(), pool, tu.TenantID, canManage)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Failed to load demo data status.", "ERR_INTERNAL")
			return
		}
		response.OK(w, payload, "OK")
	}
}

type populateRequest struct {
	PurgeFirst     bool   `json:"purge_first"`
	IncludeVerify  bool   `json:"include_verify"`
	IncludeMasters bool   `json:"include_masters"`
	Industry       string `json:"industry"`
}

type purgeRequest struct {
	IncludeMasters bool `json:"include_masters"`
}

func postPopulate(pool *pgxpool.Pool, cfg config.Config) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Not authenticated.", "ERR_UNAUTHORIZED")
			return
		}
		code, industry, err := assertDemoTenant(r.Context(), pool, tu.TenantID, cfg.DemoLeadgenTenantCode, cfg.CmsPublicTenantCode)
		if err != nil {
			if errors.Is(err, errNotDemoTenant) || errors.Is(err, errReservedDemoTarget) {
				response.Err(w, http.StatusForbidden,
					"Demo populate is only available on demo tenants.",
					"ERR_FORBIDDEN")
				return
			}
			if errors.Is(err, errMissingDemoTarget) {
				response.Err(w, http.StatusBadRequest, "No tenant selected.", "ERR_VALIDATION")
				return
			}
			response.Err(w, http.StatusInternalServerError, "Failed to verify tenant.", "ERR_INTERNAL")
			return
		}

		var body populateRequest
		if r.Body != nil && r.ContentLength != 0 {
			if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
				response.Validation(w, map[string]string{"body": "Invalid JSON."})
				return
			}
		}
		if !body.IncludeVerify {
			body.IncludeVerify = true
		}
		// Superadmins may override the seed template; everyone else uses the tenant's own.
		if tu.IsPlatformSuperadmin && body.Industry != "" {
			industry = body.Industry
		}

		steps := make([]StepResult, 0, len(PopulateScripts)+3)
		if body.PurgeFirst {
			purgeSteps, err := runPurge(r.Context(), pool, industry, tu.TenantID, body.IncludeMasters, cfg.DemoLeadgenTenantCode, cfg.CmsPublicTenantCode)
			steps = append(steps, purgeSteps...)
			if err != nil {
				response.Err(w, http.StatusInternalServerError, err.Error(), "ERR_INTERNAL")
				return
			}
			if len(purgeSteps) > 0 && !purgeSteps[0].OK {
				response.OK(w, map[string]any{"steps": steps, "company_code": code}, "Purge failed.")
				return
			}
			for _, s := range purgeSteps {
				if !s.OK {
					response.OK(w, map[string]any{"steps": steps, "company_code": code}, "Purge failed.")
					return
				}
			}
		}

		SetTenantDemoSeedStatus(r.Context(), pool, tu.TenantID, "running")

		popSteps, err := runPopulate(r.Context(), pool, industry, tu.TenantID, body.IncludeVerify, false, cfg.DemoLeadgenTenantCode, cfg.CmsPublicTenantCode)
		steps = append(steps, popSteps...)
		if err != nil {
			SetTenantDemoSeedStatus(r.Context(), pool, tu.TenantID, "failed")
			_ = audit.Log(r.Context(), pool, tu.TenantID, tu.AppUserID, "settings.demo_data.populate_failed", "demo_data", nil, map[string]any{
				"company_code": code,
				"steps":        steps,
			}, nil)
			response.Err(w, http.StatusInternalServerError, err.Error(), "ERR_DEMO_POPULATE")
			return
		}

		SetTenantDemoSeedStatus(r.Context(), pool, tu.TenantID, "done")

		_ = audit.Log(r.Context(), pool, tu.TenantID, tu.AppUserID, "settings.demo_data.populate", "demo_data", nil, map[string]any{
			"company_code":    code,
			"purge_first":     body.PurgeFirst,
			"include_verify":  body.IncludeVerify,
			"include_masters": body.IncludeMasters,
			"steps":           len(steps),
		}, nil)

		status, _ := loadStatus(r.Context(), pool, tu.TenantID, true)
		response.OK(w, map[string]any{
			"steps":        steps,
			"company_code": code,
			"status":       status,
		}, "Demo data populated.")
	}
}

func postPurge(pool *pgxpool.Pool, cfg config.Config) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Not authenticated.", "ERR_UNAUTHORIZED")
			return
		}
		code, industry, err := assertDemoTenant(r.Context(), pool, tu.TenantID, cfg.DemoLeadgenTenantCode, cfg.CmsPublicTenantCode)
		if err != nil {
			if errors.Is(err, errNotDemoTenant) || errors.Is(err, errReservedDemoTarget) {
				response.Err(w, http.StatusForbidden,
					"Demo purge is only available on demo tenants.",
					"ERR_FORBIDDEN")
				return
			}
			if errors.Is(err, errMissingDemoTarget) {
				response.Err(w, http.StatusBadRequest, "No tenant selected.", "ERR_VALIDATION")
				return
			}
			response.Err(w, http.StatusInternalServerError, "Failed to verify tenant.", "ERR_INTERNAL")
			return
		}

		var body purgeRequest
		if r.Body != nil && r.ContentLength != 0 {
			if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
				response.Validation(w, map[string]string{"body": "Invalid JSON."})
				return
			}
		}

		steps, err := runPurge(r.Context(), pool, industry, tu.TenantID, body.IncludeMasters, cfg.DemoLeadgenTenantCode, cfg.CmsPublicTenantCode)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, err.Error(), "ERR_INTERNAL")
			return
		}
		for _, s := range steps {
			if !s.OK {
				response.Err(w, http.StatusInternalServerError, s.Message, "ERR_DEMO_PURGE")
				return
			}
		}

		_ = audit.Log(r.Context(), pool, tu.TenantID, tu.AppUserID, "settings.demo_data.purge", "demo_data", nil, map[string]any{
			"company_code":    code,
			"include_masters": body.IncludeMasters,
		}, nil)

		status, _ := loadStatus(r.Context(), pool, tu.TenantID, true)
		msg := "Demo transactional data purged."
		if body.IncludeMasters {
			msg = "Demo transactional data and inventory masters purged."
		}
		response.OK(w, map[string]any{
			"steps":        steps,
			"company_code": code,
			"status":       status,
		}, msg)
	}
}
