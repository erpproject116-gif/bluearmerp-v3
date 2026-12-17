package copilot

import (
	"context"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/copilot/draftengine"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth/datascope"
)

// recheckEngineDraftApprove runs draftengine.ApproveDraft for engine-built drafts
// (payload.stage / type_key). Non-engine drafts return empty (no-op).
func recheckEngineDraftApprove(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, expiresAt time.Time, draft actionDraft) (msg, code, auditOutcome string) {
	if draft.Payload == nil {
		return "", "", ""
	}
	stage := strAny(draft.Payload["stage"])
	typeKey := strAny(draft.Payload["type_key"])
	if stage == "" && typeKey == "" {
		return "", "", ""
	}
	pending := payloadToPending(draft.Payload)
	if typeKey != "" {
		pending.TypeKey = typeKey
	}
	if stage != "" {
		pending.Stage = draftengine.DraftStage(stage)
	}

	spec, ok := draftengine.LookupType(pending.TypeKey)
	hasPerm := true
	if ok && strings.TrimSpace(spec.WritePermission) != "" {
		hasPerm = tu.HasPermission(spec.WritePermission, auth.AccessWrite)
	}

	moduleOn := true
	if ok && strings.TrimSpace(spec.ModuleCode) != "" {
		moduleOn = tenantModuleOn(ctx, pool, tu.TenantID, spec.ModuleCode)
	}

	partnerOK := true
	if id, ok := toPositiveInt64(draft.Payload["partner_id"]); ok && pool != nil {
		if err := assertTenantRow(ctx, pool, tu.TenantID, "public.inv_partners", "id", id); err != nil {
			partnerOK = false
		}
	}

	locationOK := true
	locID, hasLoc := toPositiveInt64(draft.Payload["location_id"])
	if !hasLoc {
		locID, hasLoc = toPositiveInt64(draft.Payload["branch_id"])
	}
	if hasLoc && pool != nil {
		applies, err := datascope.RoleAppliesUserScopes(ctx, pool, tu)
		if err == nil && applies && tu.ActiveBranchID > 0 && locID != tu.ActiveBranchID {
			locationOK = false
		}
	}

	out := draftengine.ApproveDraft(draftengine.ApproveInput{
		Payload:         pending,
		ExpiresAt:       expiresAt,
		Now:             time.Now().In(draftengine.ManilaLocation()),
		HasWritePerm:    hasPerm,
		ModuleOn:        moduleOn,
		PartnerStillOK:  partnerOK,
		LocationStillOK: locationOK,
	})
	if out.OK {
		return "", "", out.Audit
	}
	return out.Reason, engineApproveHTTPCode(out.Audit), out.Audit
}

// tenantModuleOn reports whether the module is enabled. Missing tenant_modules row
// is treated as on (legacy-safe, same idea as processpolicy.ModuleEnabled).
func tenantModuleOn(ctx context.Context, pool *pgxpool.Pool, tenantID int64, moduleCode string) bool {
	if pool == nil || tenantID <= 0 || strings.TrimSpace(moduleCode) == "" {
		return true
	}
	var enabled bool
	err := pool.QueryRow(ctx, `
		select is_enabled from public.tenant_modules
		where tenant_id = $1 and module_code = $2`, tenantID, moduleCode).Scan(&enabled)
	if err != nil {
		if err == pgx.ErrNoRows {
			return true
		}
		return true // fail open on read errors; permission checks still apply
	}
	return enabled
}

func engineApproveHTTPCode(audit string) string {
	switch audit {
	case "expired":
		return "ERR_DRAFT_EXPIRED"
	case "no_permission":
		return "ERR_FORBIDDEN"
	case "branch_lost":
		return "ERR_DENIED_SCOPE"
	case "partner_gone":
		return "ERR_DENIED_SCOPE"
	case "module_off":
		return "ERR_FORBIDDEN"
	default:
		return "ERR_DRAFT_NOT_READY"
	}
}

func engineApproveStatus(code string) int {
	switch code {
	case "ERR_DRAFT_EXPIRED":
		return http.StatusGone
	case "ERR_FORBIDDEN", "ERR_DENIED_SCOPE":
		return http.StatusForbidden
	default:
		return http.StatusBadRequest
	}
}
