package sampledata

import (
	"context"
	"fmt"
	"sync"
	"testing"
)

func TestTriggerLeak(t *testing.T) {
	pool := testPool(t)
	ctx := context.Background()
	svc := testService(pool)
	tenantID, userID := createSampleTenant(t, pool, "ZTL")
	actor := ownerActor(tenantID, userID)
	if _, err := svc.Load(ctx, actor, "leak-1", "lite"); err != nil {
		t.Fatal(err)
	}
	if err := svc.Remove(ctx, actor); err != nil {
		t.Fatal(err)
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := tx.Exec(ctx, `select set_config('app.sample_write_batch', '999', true)`); err != nil {
		t.Fatal(err)
	}
	_ = tx.Rollback(ctx)

	var g sync.WaitGroup
	for i := 0; i < 20; i++ {
		g.Add(1)
		go func(n int) {
			defer g.Done()
			_, _ = pool.Exec(ctx, `
				insert into public.inv_items (tenant_id, item_code, item_name, purchase_price, sales_price, vip_price, status)
				values ($1, $2, $3, 1,2,2,'active')`,
				tenantID, fmt.Sprintf("RLK%02d", n), "Leak test item")
		}(i)
	}
	g.Wait()

	var tagged int64
	_ = pool.QueryRow(ctx, `
		select count(*) from public.inv_items
		where tenant_id = $1 and sample_batch_id is not null`, tenantID).Scan(&tagged)
	if tagged > 0 {
		t.Fatalf("expected zero tagged real inserts, got %d", tagged)
	}
	var registry int64
	_ = pool.QueryRow(ctx, `
		select count(*) from public.sample_batch_rows sr
		join public.inv_items i on sr.row_id = i.id::text and sr.table_name = 'inv_items'
		where i.tenant_id = $1`, tenantID).Scan(&registry)
	if registry > 0 {
		t.Fatalf("real rows leaked into sample_batch_rows: %d", registry)
	}

	conn, err := pool.Acquire(ctx)
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Release()
	var setting string
	_ = conn.QueryRow(ctx, `select current_setting('app.sample_write_batch', true)`).Scan(&setting)
	if setting != "" {
		t.Fatalf("expected empty sample_write_batch GUC, got %q", setting)
	}
}