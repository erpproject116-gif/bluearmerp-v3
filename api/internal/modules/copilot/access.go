package copilot

import (
	"context"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

// Permissions come from DB via loadTenantUser into a process-local cache
// (AUTH_CACHE_TTL). For Baiko we re-read copilot.use from the DB so stale
// sessions still pick up migration 359 without a forced re-login (D7).

func allowCopilotAsk(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser) bool {
	if tu.IsTenantOwner || tu.IsPlatformSuperadmin {
		return true
	}
	if tu.HasPermission("copilot.use", auth.AccessRead) {
		return true
	}
	return freshHasCopilotUse(ctx, pool, tu, auth.AccessRead)
}

func allowCopilotApprove(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser) bool {
	if tu.IsTenantOwner || tu.IsPlatformSuperadmin {
		return true
	}
	if tu.HasPermission("copilot.use", auth.AccessWrite) {
		return true
	}
	return freshHasCopilotUse(ctx, pool, tu, auth.AccessWrite)
}

func freshHasCopilotUse(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, minLevel string) bool {
	if pool == nil || tu.TenantID <= 0 || tu.AppUserID <= 0 {
		return false
	}
	level := "deny"
	var roleLvl *string
	_ = pool.QueryRow(ctx, `
		select rp.access_level
		from public.tenant_role_permissions rp
		where rp.tenant_id = $1 and rp.role_code = $2 and rp.permission_code = 'copilot.use'`,
		tu.TenantID, tu.TenantRole).Scan(&roleLvl)
	if roleLvl != nil {
		level = strings.ToLower(strings.TrimSpace(*roleLvl))
	}
	if !tu.RolePreviewActive {
		var ov *string
		_ = pool.QueryRow(ctx, `
			select access_level
			from public.user_permission_overrides
			where tenant_id = $1 and user_id = $2 and permission_code = 'copilot.use'`,
			tu.TenantID, tu.AppUserID).Scan(&ov)
		if ov != nil {
			level = strings.ToLower(strings.TrimSpace(*ov))
		}
	}
	switch minLevel {
	case auth.AccessWrite:
		return level == auth.AccessWrite
	default:
		return level == auth.AccessRead || level == auth.AccessWrite
	}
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

func requireCopilotUseRead(w http.ResponseWriter, r *http.Request, pool *pgxpool.Pool, tu auth.TenantUser) bool {
	if allowCopilotAsk(r.Context(), pool, tu) {
		return true
	}
	response.Err(w, http.StatusForbidden, "You do not have permission to use Baiko. Ask an admin for Baiko access, or sign in again.", "ERR_FORBIDDEN")
	return false
}

func requireCopilotUseWrite(w http.ResponseWriter, r *http.Request, pool *pgxpool.Pool, tu auth.TenantUser) bool {
	if allowCopilotApprove(r.Context(), pool, tu) {
		return true
	}
	response.Err(w, http.StatusForbidden, "You do not have permission to approve Baiko drafts.", "ERR_FORBIDDEN")
	return false
}
