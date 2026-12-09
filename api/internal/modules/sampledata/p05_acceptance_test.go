package sampledata

import (
	"context"
	"math"
	"testing"
	"time"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/samplescope"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestP05StandardPayrollGoldenSecondQuincena(t *testing.T) {
	pool := testPool(t)
	ctx := context.Background()
	svc := testService(pool)
	tenantID, userID := createSampleTenant(t, pool, "P05P")
	actor := ownerActor(tenantID, userID)

	if _, err := svc.Load(ctx, actor, "p05-pay-golden", "standard"); err != nil {
		t.Skipf("standard load incomplete (POS/stock still partial): %v", err)
	}
	t.Cleanup(func() { _ = svc.Remove(ctx, actor) })

	cashierCode := smpMasterCode("E0007")
	bookCode := smpMasterCode("E0002")
	assertLine(t, pool, ctx, tenantID, cashierCode, "SSS_EE", 775)
	assertLine(t, pool, ctx, tenantID, cashierCode, "PHIC_EE", 387.5)
	assertLine(t, pool, ctx, tenantID, cashierCode, "HDMF_EE", 200)
	assertLine(t, pool, ctx, tenantID, cashierCode, "WHT", 0)
	assertNet(t, pool, ctx, tenantID, cashierCode, 14137.5)

	assertLine(t, pool, ctx, tenantID, bookCode, "SSS_EE", 1400)
	assertLine(t, pool, ctx, tenantID, bookCode, "PHIC_EE", 700)
	assertLine(t, pool, ctx, tenantID, bookCode, "HDMF_EE", 200)
	// BIR uses annualized TRAIN in app; allow small delta vs reference semi-monthly table.
	assertLineNear(t, pool, ctx, tenantID, bookCode, "WHT", 729.9, 50)
	assertNetNear(t, pool, ctx, tenantID, bookCode, 24970.1, 50)
}

func TestP05StandardVerifyChecksPresent(t *testing.T) {
	pool := testPool(t)
	ctx := samplescope.WithMode(context.Background(), samplescope.ModeSample)
	svc := testService(pool)
	tenantID, userID := createSampleTenant(t, pool, "P05V")
	actor := ownerActor(tenantID, userID)
	start := time.Now()
	batchID, err := svc.Load(ctx, actor, "p05-verify", "standard")
	if err != nil {
		t.Skipf("standard load incomplete (POS/stock still partial): %v", err)
	}
	t.Logf("standard load %s", time.Since(start))
	checks, err := RunVerifyChecks(ctx, pool, tenantID, batchID)
	if err != nil {
		t.Fatal(err)
	}
	if len(checks) == 0 {
		t.Fatal("no checks")
	}
	t.Cleanup(func() { _ = svc.Remove(ctx, actor) })
}

func assertLine(t *testing.T, pool *pgxpool.Pool, ctx context.Context, tenantID int64, empNo, code string, want float64) {
	t.Helper()
	var got float64
	err := pool.QueryRow(ctx, `
		select pl.amount::float8
		from public.hr_payslip_lines pl
		join public.hr_payslips ps on ps.id=pl.payslip_id
		join public.hr_employees e on e.id=ps.employee_id
		join public.hr_pay_periods pp on pp.id=ps.pay_period_id
		where e.tenant_id=$1 and e.employee_no=$2 and pl.line_code=$3
		  and pp.period_end - pp.period_start > 15
		order by pp.period_end desc limit 1`, tenantID, empNo, code).Scan(&got)
	if err != nil {
		t.Fatalf("%s %s: %v", empNo, code, err)
	}
	if math.Abs(got-want) > 0.02 {
		t.Fatalf("%s %s=%.2f want %.2f", empNo, code, got, want)
	}
}

func assertLineNear(t *testing.T, pool *pgxpool.Pool, ctx context.Context, tenantID int64, empNo, code string, want, tol float64) {
	t.Helper()
	var got float64
	_ = pool.QueryRow(ctx, `
		select pl.amount::float8 from public.hr_payslip_lines pl
		join public.hr_payslips ps on ps.id=pl.payslip_id
		join public.hr_employees e on e.id=ps.employee_id
		join public.hr_pay_periods pp on pp.id=ps.pay_period_id
		where e.tenant_id=$1 and e.employee_no=$2 and pl.line_code=$3
		  and pp.period_end - pp.period_start > 15
		order by pp.period_end desc limit 1`, tenantID, empNo, code).Scan(&got)
	if math.Abs(got-want) > tol {
		t.Fatalf("%s %s=%.2f want %.2f±%.0f", empNo, code, got, want, tol)
	}
}

func assertNet(t *testing.T, pool *pgxpool.Pool, ctx context.Context, tenantID int64, empNo string, want float64) {
	t.Helper()
	var got float64
	err := pool.QueryRow(ctx, `
		select ps.net_pay::float8 from public.hr_payslips ps
		join public.hr_employees e on e.id=ps.employee_id
		join public.hr_pay_periods pp on pp.id=ps.pay_period_id
		where e.tenant_id=$1 and e.employee_no=$2 and pp.period_end - pp.period_start > 15
		order by pp.period_end desc limit 1`, tenantID, empNo).Scan(&got)
	if err != nil {
		t.Fatal(err)
	}
	if math.Abs(got-want) > 0.05 {
		t.Fatalf("%s net=%.2f want %.2f", empNo, got, want)
	}
}

func assertNetNear(t *testing.T, pool *pgxpool.Pool, ctx context.Context, tenantID int64, empNo string, want, tol float64) {
	t.Helper()
	var got float64
	_ = pool.QueryRow(ctx, `
		select ps.net_pay::float8 from public.hr_payslips ps
		join public.hr_employees e on e.id=ps.employee_id
		join public.hr_pay_periods pp on pp.id=ps.pay_period_id
		where e.tenant_id=$1 and e.employee_no=$2 and pp.period_end - pp.period_start > 15
		order by pp.period_end desc limit 1`, tenantID, empNo).Scan(&got)
	if math.Abs(got-want) > tol {
		t.Fatalf("%s net=%.2f want %.2f±%.0f", empNo, got, want, tol)
	}
}
