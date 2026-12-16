package copilot

import (
	"testing"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

func TestRecheckDraftPayloadScope_NilPoolEmptyPayload(t *testing.T) {
	tu := auth.TenantUser{TenantID: 1}
	msg, code := recheckDraftPayloadScope(nil, nil, tu, actionDraft{Payload: nil})
	if msg != "" || code != "" {
		t.Fatalf("empty payload should pass without pool checks: %s %s", msg, code)
	}
}

func TestRecheckDraftPayloadScope_NilPoolWithID(t *testing.T) {
	tu := auth.TenantUser{TenantID: 1}
	msg, _ := recheckDraftPayloadScope(nil, nil, tu, actionDraft{
		Payload: map[string]any{"partner_id": float64(99)},
	})
	if msg == "" {
		t.Fatal("expected failure when pool is nil but ids present")
	}
}
