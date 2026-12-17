package draftengine

import (
	"strings"
	"time"
)

// ApproveInput is the re-check context on Approve.
type ApproveInput struct {
	Payload          PendingPayload
	ExpiresAt        time.Time
	Now              time.Time
	HasWritePerm     bool
	ModuleOn         bool
	PartnerStillOK   bool
	LocationStillOK  bool
}

// ApproveOutcome is Prefill seed or a refusal.
type ApproveOutcome struct {
	OK       bool
	Reason   string
	SeedKind string
	UIPath   string
	Audit    string
}

// ApproveDraft re-checks permission, module, expiry, stage, and ids.
func ApproveDraft(in ApproveInput) ApproveOutcome {
	spec, ok := LookupType(in.Payload.TypeKey)
	if !ok {
		return ApproveOutcome{Reason: "Unknown draft type."}
	}
	if !CanApprove(in.Payload.Stage) {
		return ApproveOutcome{Reason: "This draft is not ready to approve yet."}
	}
	if !in.ExpiresAt.IsZero() && in.Now.After(in.ExpiresAt) {
		return ApproveOutcome{Reason: "This draft expired. Ask again to refresh it.", Audit: "expired"}
	}
	if !in.HasWritePerm {
		return ApproveOutcome{Reason: "You don't have permission to create " + strings.ToLower(spec.Label) + "s. Ask your admin for write access.", Audit: "no_permission"}
	}
	if !in.ModuleOn {
		return ApproveOutcome{Reason: spec.Label + " is turned off for this workspace.", Audit: "module_off"}
	}
	if !in.PartnerStillOK {
		return ApproveOutcome{Reason: "That customer or supplier is no longer available.", Audit: "partner_gone"}
	}
	if !in.LocationStillOK {
		return ApproveOutcome{Reason: "You can only use your allowed branches.", Audit: "branch_lost"}
	}
	return ApproveOutcome{
		OK:       true,
		SeedKind: spec.SeedKind,
		UIPath:   spec.UIPath,
		Audit:    "approved_prefill",
	}
}

// DraftCardSummary is shown on the Baiko draft card.
func DraftCardSummary(typeKey, reason string, risk RiskLevel) string {
	msg := reason
	if risk == RiskHigh {
		msg += "\nCheck every amount — nothing is posted until you save."
	}
	_ = typeKey
	return strings.TrimSpace(msg)
}
