package copilot

import (
	"testing"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

func TestAllowCopilotAsk_Owner(t *testing.T) {
	tu := auth.TenantUser{IsTenantOwner: true}
	ok, err := allowCopilotAsk(nil, nil, tu)
	if err != nil || !ok {
		t.Fatal("owner should ask")
	}
}

func TestAllowCopilotApprove_Owner(t *testing.T) {
	tu := auth.TenantUser{IsTenantOwner: true}
	ok, err := allowCopilotApprove(nil, nil, tu)
	if err != nil || !ok {
		t.Fatal("owner should approve")
	}
}

func TestAllowCopilotAsk_NoPermNoPool(t *testing.T) {
	tu := auth.TenantUser{TenantID: 1, AppUserID: 2, TenantRole: "member"}
	ok, err := allowCopilotAsk(nil, nil, tu)
	if err != nil || ok {
		t.Fatal("member without pool/perm must be denied")
	}
}

func TestCopilotUseLevel(t *testing.T) {
	cases := []struct {
		level, min string
		want       bool
	}{
		{"read", auth.AccessRead, true},
		{"write", auth.AccessRead, true},
		{"deny", auth.AccessRead, false},
		{"read", auth.AccessWrite, false},
		{"write", auth.AccessWrite, true},
	}
	for _, c := range cases {
		got := copilotUseLevelAllows(c.level, c.min)
		if got != c.want {
			t.Fatalf("%q min %q => %v want %v", c.level, c.min, got, c.want)
		}
	}
}

func copilotUseLevelAllows(level, minLevel string) bool {
	switch minLevel {
	case auth.AccessWrite:
		return level == auth.AccessWrite
	default:
		return level == auth.AccessRead || level == auth.AccessWrite
	}
}