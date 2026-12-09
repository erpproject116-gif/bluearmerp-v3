package demodata

import (
	"context"
	"os"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
)

func TestDemoSQLRequiresGUC(t *testing.T) {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		t.Skip("DATABASE_URL unset")
	}

	ctx := context.Background()
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatalf("pool: %v", err)
	}
	defer pool.Close()

	sql, err := readSQL("", purgeScript)
	if err != nil {
		t.Fatalf("read purge sql: %v", err)
	}

	conn, err := pool.Acquire(ctx)
	if err != nil {
		t.Fatalf("acquire: %v", err)
	}
	defer conn.Release()

	_, _ = conn.Exec(ctx, `select set_config('app.demo_tenant', '', false)`)
	if _, err := conn.Exec(ctx, sql); err == nil {
		t.Fatal("expected purge to fail when app.demo_tenant is unset")
	}

	var nonDemoID int64
	err = pool.QueryRow(ctx, `
		select id from public.tenants
		where coalesce(is_demo, false) = false
		order by id limit 1`).Scan(&nonDemoID)
	if err != nil {
		t.Skipf("no non-demo tenant for isolation check: %v", err)
	}
	if _, err := conn.Exec(ctx, `select set_config('app.demo_tenant', $1, false)`, nonDemoID); err != nil {
		t.Fatalf("set guc: %v", err)
	}
	if _, err := conn.Exec(ctx, sql); err == nil {
		t.Fatal("expected purge to fail when target tenant is not is_demo")
	}
}