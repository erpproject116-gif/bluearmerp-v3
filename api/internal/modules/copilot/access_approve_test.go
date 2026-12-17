package copilot

import (
	"testing"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

func TestAllowCopilotApprove_nilPoolDenied(t *testing.T) {
	tu := auth.TenantUser{
		TenantID:   1,
		AppUserID:  2,
		TenantRole: "member",
	}.WithPermissions(map[string]string{"copilot.use": auth.AccessWrite})
	ok, err := allowCopilotApprove(nil, nil, tu)
	if err != nil || ok {
		t.Fatal("approve must fail closed without DB (cached perms are not trusted)")
	}
}

func TestFreshHasCopilotUse_readNotEnoughForApprove(t *testing.T) {
	if copilotUseLevelAllows("read", auth.AccessWrite) {
		t.Fatal("read level must not satisfy write approve")
	}
}