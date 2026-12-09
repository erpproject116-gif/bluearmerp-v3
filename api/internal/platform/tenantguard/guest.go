package tenantguard

import (
	"context"
	"strings"
)

// IsGuestDemo reports whether the tenant is an active one-click guest practice workspace.
func IsGuestDemo(ctx context.Context, q Querier, tenantID int64) bool {
	if q == nil || tenantID <= 0 {
		return false
	}
	var kind *string
	err := q.QueryRow(ctx, `
		select demo_kind from public.tenants where id = $1`, tenantID).Scan(&kind)
	if err != nil || kind == nil {
		return false
	}
	return strings.EqualFold(strings.TrimSpace(*kind), "guest")
}