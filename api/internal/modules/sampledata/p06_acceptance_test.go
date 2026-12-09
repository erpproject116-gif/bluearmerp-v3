package sampledata

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/day1commercial"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/middleware"
)

func TestTrialSampleLoadWhileCommercialSetupLocked(t *testing.T) {
	pool := testPool(t)
	ctx := context.Background()
	svc := testService(pool)
	tenantID, userID := createSampleTenant(t, pool, "Z06T")
	var custID int64
	email := fmt.Sprintf("trial%d@test.local", time.Now().UnixNano())
	if err := pool.QueryRow(ctx, `
		insert into public.platform_customers (tenant_id, email, full_name, commercial_status)
		values ($1,$3,'Trial', $2) returning id`,
		tenantID, day1commercial.StatusSetup, email).Scan(&custID); err != nil {
		t.Fatal(err)
	}
	day1commercial.InvalidateTenant(tenantID)
	blocked, status, err := day1commercial.WriteBlocked(ctx, pool, tenantID)
	if err != nil || !blocked || status != day1commercial.StatusSetup {
		t.Fatalf("expected setup lock, blocked=%v status=%s err=%v", blocked, status, err)
	}
	actor := ownerActor(tenantID, userID)
	batchID, err := svc.Load(ctx, actor, "p06-trial-1", "lite")
	if err != nil {
		t.Fatalf("sample load should work under setup lock: %v", err)
	}
	if batchID <= 0 {
		t.Fatal("expected batch")
	}
	t.Cleanup(func() { _ = svc.Remove(ctx, actor) })
}

func TestCommercialMiddlewareStillBlocksSalesPost(t *testing.T) {
	pool := testPool(t)
	tenantID, _ := createSampleTenant(t, pool, "Z06C")
	var custID int64
	lockEmail := fmt.Sprintf("lock%d@test.local", time.Now().UnixNano())
	if err := pool.QueryRow(context.Background(), `
		insert into public.platform_customers (tenant_id, email, full_name, commercial_status)
		values ($1,$3,'Lock', $2) returning id`,
		tenantID, day1commercial.StatusSetup, lockEmail).Scan(&custID); err != nil {
		t.Fatal(err)
	}
	day1commercial.InvalidateTenant(tenantID)

	handler := middleware.RequireCommercialUnlocked(pool)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))
	req := httptest.NewRequest(http.MethodPost, "/api/v1/sales/sales", nil)
	tu := auth.TenantUser{TenantID: tenantID, AppUserID: 1, TenantRole: "store_admin", IsStoreAdmin: true}
	req = req.WithContext(context.WithValue(req.Context(), auth.UserContextKey, tu))
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusPaymentRequired {
		t.Fatalf("expected 402, got %d body=%s", rec.Code, rec.Body.String())
	}
	if !strings.Contains(rec.Body.String(), "Day 1") {
		t.Fatalf("expected day1 message, got %s", rec.Body.String())
	}
}

func TestPaidStyleFingerprintAfterLoadRemove(t *testing.T) {
	TestFingerprintRealDataUnchanged(t)
}

func TestAuditLogRecordsLoadAndRemove(t *testing.T) {
	pool := testPool(t)
	ctx := context.Background()
	svc := testService(pool)
	tenantID, userID := createSampleTenant(t, pool, "Z06A")
	actor := ownerActor(tenantID, userID)
	if _, err := svc.Load(ctx, actor, "audit-key", "lite"); err != nil {
		t.Fatal(err)
	}
	var loadCount int64
	_ = pool.QueryRow(ctx, `
		select count(*) from public.audit_logs
		where tenant_id=$1 and action_code like 'sample_data.load%' and actor_user_id=$2`,
		tenantID, userID).Scan(&loadCount)
	if loadCount < 1 {
		t.Fatalf("expected load audit, got %d", loadCount)
	}
	if err := svc.Remove(ctx, actor); err != nil {
		t.Fatal(err)
	}
	var removeCount int64
	_ = pool.QueryRow(ctx, `
		select count(*) from public.audit_logs
		where tenant_id=$1 and action_code like 'sample_data.remove%' and actor_user_id=$2`,
		tenantID, userID).Scan(&removeCount)
	if removeCount < 1 {
		t.Fatalf("expected remove audit, got %d", removeCount)
	}
}

func TestOwnerCanLoadCashierForbidden(t *testing.T) {
	TestPermissionsService(t)
}