package sampledata

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
)

type VerifyCheck struct {
	Key     string `json:"key"`
	OK      bool   `json:"ok"`
	Message string `json:"message"`
	Count   int64  `json:"count,omitempty"`
}

func RunVerifyChecks(ctx context.Context, pool *pgxpool.Pool, tenantID, batchID int64) ([]VerifyCheck, error) {
	checks := []VerifyCheck{
		countCheck(ctx, pool, "overdue_invoices", tenantID, batchID, 6, `
			select count(*) from public.sa_sales s
			where s.tenant_id=$1 and s.sample_batch_id=$2 and s.deleted_at is null
			  and s.due_date < current_date
			  and coalesce(s.grand_total,0) > coalesce((
			    select sum(a.applied_amount) from public.fin_receipt_applications a where a.sales_id=s.id
			  ),0) + 0.01`),
		countCheck(ctx, pool, "approvals_waiting", tenantID, batchID, 4, `
			select count(*) from public.approval_requests
			where tenant_id=$1 and sample_batch_id=$2 and status='e_approval'`),
		countCheck(ctx, pool, "transfers_in_transit", tenantID, batchID, 2, `
			select count(*) from public.inv_stock_entries
			where tenant_id=$1 and sample_batch_id=$2 and entry_type='transfer' and status='in_transit'`),
		countCheck(ctx, pool, "voided_sales", tenantID, batchID, 5, `
			select count(*) from public.sa_sales
			where tenant_id=$1 and sample_batch_id=$2 and deleted_at is not null`),
		countCheck(ctx, pool, "partial_payments", tenantID, batchID, 5, `
			select count(*) from (
			  select s.id
			  from public.sa_sales s
			  join public.fin_receipt_applications a on a.sales_id=s.id
			  where s.tenant_id=$1 and s.sample_batch_id=$2 and s.deleted_at is null
			  group by s.id, s.grand_total
			  having sum(a.applied_amount) > 0.01 and sum(a.applied_amount) < s.grand_total - 0.01
			) x`),
		countCheck(ctx, pool, "low_stock_llc", tenantID, batchID, 5, `
			select count(*) from public.inv_item_location_balances b
			join public.inv_items i on i.id=b.item_id
			join public.inv_locations l on l.id=b.location_id
			where b.tenant_id=$1 and b.sample_batch_id=$2
			  and l.location_code like '%LLC%'
			  and i.reorder_qty > 0 and b.qty_on_hand < i.reorder_qty`),
	}
	for i := range checks {
		if checks[i].Message == "" && checks[i].OK {
			checks[i].Message = "ok"
		}
	}
	return checks, nil
}

func countCheck(ctx context.Context, pool *pgxpool.Pool, key string, tenantID, batchID, min int64, sql string) VerifyCheck {
	var n int64
	_ = pool.QueryRow(ctx, sql, tenantID, batchID).Scan(&n)
	ok := n >= min
	msg := "ok"
	if !ok {
		msg = fmt.Sprintf("need >= %d, got %d", min, n)
	}
	return VerifyCheck{Key: key, OK: ok, Count: n, Message: msg}
}