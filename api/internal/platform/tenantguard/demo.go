package tenantguard

import (
	"context"

	"github.com/jackc/pgx/v5"
)

// Querier is satisfied by *pgxpool.Pool, *pgxpool.Conn, and pgx.Tx.
type Querier interface {
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}

// IsDemo reports whether the tenant exists and has is_demo set.
func IsDemo(ctx context.Context, q Querier, tenantID int64) bool {
	if q == nil || tenantID <= 0 {
		return false
	}
	var isDemo bool
	err := q.QueryRow(ctx, `
		select coalesce(is_demo, false)
		from public.tenants
		where id = $1`, tenantID).Scan(&isDemo)
	return err == nil && isDemo
}