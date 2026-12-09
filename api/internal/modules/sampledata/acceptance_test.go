package sampledata

import (
	"context"
	"errors"
	"testing"
)

func errorsAsBlockedRef(err error, target *blockedRefError) bool {
	var b blockedRefError
	if errors.As(err, &b) {
		*target = b
		return true
	}
	return false
}

func TestIdempotentLoadSameKey(t *testing.T) {
	pool := testPool(t)
	ctx := context.Background()
	svc := testService(pool)
	tenantID, userID := createSampleTenant(t, pool, "ZID")
	actor := ownerActor(tenantID, userID)
	a, err := svc.Load(ctx, actor, "same-key", "lite")
	if err != nil {
		t.Fatal(err)
	}
	b, err := svc.Load(ctx, actor, "same-key", "lite")
	if err != nil {
		t.Fatal(err)
	}
	if a != b {
		t.Fatalf("expected same batch id %d got %d", a, b)
	}
	t.Cleanup(func() { _ = svc.Remove(ctx, actor) })
}

func TestLoadActiveBatchConflict(t *testing.T) {
	pool := testPool(t)
	ctx := context.Background()
	svc := testService(pool)
	tenantID, userID := createSampleTenant(t, pool, "ZC1")
	actor := ownerActor(tenantID, userID)
	if _, err := svc.Load(ctx, actor, "key-a", "lite"); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Load(ctx, actor, "key-b", "lite"); err != errActiveBatch {
		t.Fatalf("expected active batch conflict, got %v", err)
	}
	t.Cleanup(func() { _ = svc.Remove(ctx, actor) })
}

func TestPermissionsService(t *testing.T) {
	pool := testPool(t)
	ctx := context.Background()
	svc := testService(pool)
	tenantID, userID := createSampleTenant(t, pool, "ZP1")
	cashier := cashierActor(tenantID, userID)
	if err := assertActor(cashier); err != errForbidden {
		t.Fatalf("cashier should be forbidden: %v", err)
	}
	if _, err := svc.Status(ctx, cashier); err != errForbidden {
		t.Fatalf("cashier status: %v", err)
	}
}

func TestRemoveAbortOnRealReference(t *testing.T) {
	pool := testPool(t)
	ctx := context.Background()
	svc := testService(pool)
	tenantID, userID := createSampleTenant(t, pool, "ZAB")
	actor := ownerActor(tenantID, userID)
	batchID, err := svc.Load(ctx, actor, "abort-1", "lite")
	if err != nil {
		t.Fatal(err)
	}
	var sampleItemID int64
	err = pool.QueryRow(ctx, `
		select i.id from inv_items i
		where i.tenant_id = $1 and i.sample_batch_id = $2 limit 1`, tenantID, batchID).Scan(&sampleItemID)
	if err != nil {
		t.Fatal(err)
	}
	var listID int64
	if err := pool.QueryRow(ctx, `
		insert into inv_price_lists (tenant_id,name,is_selling,is_active)
		values ($1,'Real list',true,true) returning id`, tenantID).Scan(&listID); err != nil {
		t.Fatal(err)
	}
	if _, err := pool.Exec(ctx, `
		insert into inv_price_list_items (price_list_id, item_id, rate)
		values ($1,$2,10)`, listID, sampleItemID); err != nil {
		t.Fatal(err)
	}
	removeErr := svc.Remove(ctx, actor)
	if removeErr == nil {
		t.Fatal("expected remove abort")
	}
	var blocked blockedRefError
	if !errorsAsBlockedRef(removeErr, &blocked) {
		t.Fatalf("expected blocked reference error, got %v", removeErr)
	}
	var still int64
	_ = pool.QueryRow(ctx, `select count(*) from inv_items where id=$1`, sampleItemID).Scan(&still)
	if still != 1 {
		t.Fatalf("sample item should remain after abort, count=%d", still)
	}
	t.Cleanup(func() {
		_, _ = pool.Exec(ctx, `delete from inv_price_list_items where price_list_id=$1`, listID)
		_, _ = pool.Exec(ctx, `delete from inv_price_lists where id=$1`, listID)
		_ = svc.Remove(ctx, actor)
	})
}