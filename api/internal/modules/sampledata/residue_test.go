package sampledata

import (
	"context"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
)

func TestResidueAfterRemove(t *testing.T) {
	pool := testPool(t)
	ctx := context.Background()
	svc := testService(pool)
	tenantID, userID := createSampleTenant(t, pool, "ZRS")
	actor := ownerActor(tenantID, userID)
	if _, err := svc.Load(ctx, actor, "residue-1", "lite"); err != nil {
		t.Fatal(err)
	}
	if err := svc.Remove(ctx, actor); err != nil {
		t.Fatal(err)
	}
	for _, table := range TaggedTables {
		if !tableHasSampleColumn(ctx, pool, table) {
			continue
		}
		if tableHasTenantColumn(ctx, pool, table) {
			var n int64
			if err := pool.QueryRow(ctx,
				`select count(*) from public.`+table+` where tenant_id = $1 and sample_batch_id is not null`,
				tenantID).Scan(&n); err == nil && n > 0 {
				t.Fatalf("residue in %s: %d rows", table, n)
			}
		}
	}
	var orphan int64
	_ = pool.QueryRow(ctx, `
		select count(*) from public.sample_batch_rows sr
		join public.sample_batches sb on sb.id = sr.batch_id
		where sb.tenant_id = $1`, tenantID).Scan(&orphan)
	if orphan > 0 {
		t.Fatalf("sample_batch_rows still has %d rows for tenant", orphan)
	}
}

func tableHasSampleColumn(ctx context.Context, pool *pgxpool.Pool, table string) bool {
	var ok bool
	_ = pool.QueryRow(ctx, `
		select exists (
		  select 1 from information_schema.columns
		  where table_schema='public' and table_name=$1 and column_name='sample_batch_id'
		)`, table).Scan(&ok)
	return ok
}

func tableHasTenantColumn(ctx context.Context, pool *pgxpool.Pool, table string) bool {
	var ok bool
	_ = pool.QueryRow(ctx, `
		select exists (
		  select 1 from information_schema.columns
		  where table_schema='public' and table_name=$1 and column_name='tenant_id'
		)`, table).Scan(&ok)
	return ok
}