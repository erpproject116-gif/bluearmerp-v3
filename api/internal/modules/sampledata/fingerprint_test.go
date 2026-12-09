package sampledata

import (
	"context"
	"testing"
)

func TestFingerprintRealDataUnchanged(t *testing.T) {
	pool := testPool(t)
	ctx := context.Background()
	svc := testService(pool)
	tenantID, userID := createSampleTenant(t, pool, "ZFP")
	otherID, _ := createSampleTenant(t, pool, "ZFP2")
	if err := seedRealBaseline(ctx, pool, tenantID); err != nil {
		t.Fatal(err)
	}
	before, err := tenantFingerprints(ctx, pool, tenantID)
	if err != nil {
		t.Fatal(err)
	}
	otherBefore, err := tenantFingerprints(ctx, pool, otherID)
	if err != nil {
		t.Fatal(err)
	}
	actor := ownerActor(tenantID, userID)
	key := "fp-test-1"
	batchID, err := svc.Load(ctx, actor, key, "lite")
	if err != nil {
		t.Fatalf("load: %v", err)
	}
	if batchID <= 0 {
		t.Fatal("expected batch id")
	}
	if err := svc.Remove(ctx, actor); err != nil {
		t.Fatalf("remove: %v", err)
	}
	after, err := tenantFingerprints(ctx, pool, tenantID)
	if err != nil {
		t.Fatal(err)
	}
	for table, hash := range before {
		if after[table] != hash {
			t.Fatalf("fingerprint mismatch on %s before=%s after=%s", table, hash, after[table])
		}
	}
	otherAfter, err := tenantFingerprints(ctx, pool, otherID)
	if err != nil {
		t.Fatal(err)
	}
	for table, hash := range otherBefore {
		if otherAfter[table] != hash {
			t.Fatalf("other tenant touched on %s", table)
		}
	}
}