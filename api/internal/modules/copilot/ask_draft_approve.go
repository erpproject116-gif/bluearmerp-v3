package copilot

import (
	"context"
	"net/http"
	"strings"
	"time"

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
		ModuleOn:        true, // module gate is elsewhere; flip when tenant module map is wired
		PartnerStillOK:  partnerOK,
		LocationStillOK: locationOK,
	})
	if out.OK {
		return "", "", out.Audit
	}
	return out.Reason, engineApproveHTTPCode(out.Audit), out.Audit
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
