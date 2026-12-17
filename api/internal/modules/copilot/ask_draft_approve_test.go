package copilot

import (
	"context"
	"testing"
	"time"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/copilot/draftengine"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

func TestRecheckEngineDraftApprove_SkipNonEngine(t *testing.T) {
	tu := auth.TenantUser{IsTenantOwner: true}
	msg, code, audit := recheckEngineDraftApprove(context.Background(), nil, tu, time.Time{}, actionDraft{
		Type:    "open_quotation",
		Payload: map[string]any{"note": "legacy"},
	})
	if msg != "" || code != "" || audit != "" {
		t.Fatalf("expected skip, got msg=%q code=%q audit=%q", msg, code, audit)
	}
}

func TestRecheckEngineDraftApprove_NotReady(t *testing.T) {
	tu := auth.TenantUser{IsTenantOwner: true}
	msg, code, audit := recheckEngineDraftApprove(context.Background(), nil, tu, time.Now().Add(time.Hour), actionDraft{
		Type: "open_quotation",
		Payload: map[string]any{
			"stage":    string(draftengine.StageCollecting),
			"type_key": "quotation",
		},
	})
	if msg == "" || code != "ERR_DRAFT_NOT_READY" {
		t.Fatalf("expected not ready, got msg=%q code=%q audit=%q", msg, code, audit)
	}
}

func TestRecheckEngineDraftApprove_NoPermission(t *testing.T) {
	tu := auth.TenantUser{TenantRole: "member"}.WithPermissions(map[string]string{})
	msg, code, audit := recheckEngineDraftApprove(context.Background(), nil, tu, time.Now().Add(time.Hour), actionDraft{
		Type: "open_quotation",
		Payload: map[string]any{
			"stage":    string(draftengine.StageReady),
			"type_key": "quotation",
		},
	})
	if audit != "no_permission" || code != "ERR_FORBIDDEN" || msg == "" {
		t.Fatalf("expected no_permission, got msg=%q code=%q audit=%q", msg, code, audit)
	}
}

func TestRecheckEngineDraftApprove_ReadyOwner(t *testing.T) {
	tu := auth.TenantUser{IsTenantOwner: true}
	msg, code, audit := recheckEngineDraftApprove(context.Background(), nil, tu, time.Now().Add(time.Hour), actionDraft{
		Type: "open_quotation",
		Payload: map[string]any{
			"stage":    string(draftengine.StageReady),
			"type_key": "quotation",
		},
	})
	if msg != "" || code != "" || audit != "approved_prefill" {
		t.Fatalf("expected approved_prefill, got msg=%q code=%q audit=%q", msg, code, audit)
	}
}

func TestTenantModuleOn_NilPoolDefaultsOn(t *testing.T) {
	if !tenantModuleOn(context.Background(), nil, 1, "quotation") {
		t.Fatal("nil pool should fail open")
	}
	if !tenantModuleOn(context.Background(), nil, 1, "") {
		t.Fatal("empty module should be on")
	}
}
