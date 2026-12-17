//go:build integration

package copilot

import (
	"context"
	"os"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

func testPoolIntegration(t *testing.T) *pgxpool.Pool {
	t.Helper()
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		t.Skip("DATABASE_URL not set")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatalf("pool: %v", err)
	}
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		t.Fatalf("ping: %v", err)
	}
	t.Cleanup(pool.Close)
	return pool
}

// Revokes copilot.use for the role and expects the next fresh read to deny (D7).
func TestFreshHasCopilotUse_RevokeImmediate(t *testing.T) {
	pool := testPoolIntegration(t)
	ctx := context.Background()

	var tenantID int64
	var roleCode, permLevel string
	err := pool.QueryRow(ctx, `
		select rp.tenant_id, rp.role_code, rp.access_level
		from public.tenant_role_permissions rp
		where rp.permission_code = 'copilot.use' and rp.access_level in ('read','write')
		limit 1`).Scan(&tenantID, &roleCode, &permLevel)
	if err != nil {
		t.Skip("no copilot.use role row in DB")
	}

	var userID int64
	err = pool.QueryRow(ctx, `
		select id from public.users
		where tenant_id = $1 and tenant_role = $2 and status = 'active'
		limit 1`, tenantID, roleCode).Scan(&userID)
	if err != nil {
		t.Skip("no user for copilot.use role")
	}

	tu := auth.TenantUser{TenantID: tenantID, AppUserID: userID, TenantRole: roleCode}
	ok, err := freshHasCopilotUse(ctx, pool, tu, auth.AccessRead)
	if err != nil || !ok {
		t.Fatalf("expected grant before revoke, ok=%v err=%v", ok, err)
	}

	_, err = pool.Exec(ctx, `
		update public.tenant_role_permissions
		set access_level = 'deny'
		where tenant_id = $1 and role_code = $2 and permission_code = 'copilot.use'`,
		tenantID, roleCode)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		_, _ = pool.Exec(context.Background(), `
			update public.tenant_role_permissions
			set access_level = $3
			where tenant_id = $1 and role_code = $2 and permission_code = 'copilot.use'`,
			tenantID, roleCode, permLevel)
	})

	ok, err = freshHasCopilotUse(ctx, pool, tu, auth.AccessRead)
	if err != nil {
		t.Fatalf("db read: %v", err)
	}
	if ok {
		t.Fatal("expected deny immediately after revoke in DB")
	}
}