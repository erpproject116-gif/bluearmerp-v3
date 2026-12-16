package copilot

import (
	"testing"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

func TestAllowCopilotAsk_Owner(t *testing.T) {
	tu := auth.TenantUser{IsTenantOwner: true}
	if !allowCopilotAsk(nil, nil, tu) {
		t.Fatal("owner should ask")
	}
}

func TestAllowCopilotApprove_Owner(t *testing.T) {
	tu := auth.TenantUser{IsTenantOwner: true}
	if !allowCopilotApprove(nil, nil, tu) {
		t.Fatal("owner should approve")
	}
}

func TestAllowCopilotAsk_NoPermNoPool(t *testing.T) {
	tu := auth.TenantUser{TenantID: 1, AppUserID: 2, TenantRole: "member"}
	if allowCopilotAsk(nil, nil, tu) {
		t.Fatal("member without pool/perm must be denied")
	}
}
