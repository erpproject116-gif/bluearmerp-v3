package demodata

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

// SetTenantDemoSeedStatus records demodata seed progress on a demo tenant.
func SetTenantDemoSeedStatus(ctx context.Context, pool *pgxpool.Pool, tenantID int64, status string) {
	if tenantID <= 0 || status == "" {
		return
	}
	_, _ = pool.Exec(ctx, `
		update public.tenants
		set demo_seed_status = $2, updated_at = now()
		where id = $1 and is_demo = true`, tenantID, status)
}