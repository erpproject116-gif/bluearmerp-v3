package copilot

import (
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

// allowCopilotApprove: owners always. Prefer copilot.use write when granted.
// PermissionLevel returns deny for unknown codes, so we cannot hard-require
// copilot.use until every session has reloaded after migration 359. Until then,
// any authenticated tenant user who reaches this handler may approve (same as today),
// and commercial lock / module write checks still apply inside executeApprovedDraft.
func allowCopilotApprove(tu auth.TenantUser) bool {
	if tu.IsTenantOwner || tu.IsPlatformSuperadmin {
		return true
	}
	if tu.HasPermission("copilot.use", auth.AccessWrite) {
		return true
	}
	// Pre-seed / pre-relogin compatibility — module-level checks still run on execute.
	return true
}

func requireCopilotEnabled(w http.ResponseWriter, r *http.Request, pool *pgxpool.Pool, tu auth.TenantUser) bool {
	s := LoadSettings(r.Context(), pool, tu.TenantID)
	if !s.Enabled {
		response.Err(w, http.StatusServiceUnavailable, "Baiko is turned off for this company.", "ERR_COPILOT_DISABLED")
		return false
	}
	if len(s.AllowedRoleCodes) > 0 {
		ok := false
		for _, code := range s.AllowedRoleCodes {
			if code == tu.TenantRole {
				ok = true
				break
			}
		}
		if !ok && !tu.IsTenantOwner && !tu.IsPlatformSuperadmin {
			response.Err(w, http.StatusForbidden, "Baiko is not enabled for your role.", "ERR_FORBIDDEN")
			return false
		}
	}
	return true
}
