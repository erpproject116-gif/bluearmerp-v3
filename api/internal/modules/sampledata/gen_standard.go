package sampledata

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/hr"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/approval"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

func runStandardDocumentSteps(ctx context.Context, pool *pgxpool.Pool, tenantID, userID, batchID int64) error {
	anchor, err := loadBatchAnchor(ctx, pool, batchID)
	if err != nil {
		return err
	}
	if err := seedStandardHolidays(ctx, pool, tenantID, batchID, anchor); err != nil {
		return err
	}
	if err := seedStandardPayroll(ctx, pool, tenantID, userID, batchID, anchor); err != nil {
		return err
	}
	return seedStandardApprovals(ctx, pool, tenantID, userID, batchID)
}

func seedStandardHolidays(ctx context.Context, pool *pgxpool.Pool, tenantID, batchID int64, anchor time.Time) error {
	raw, err := masterFS.ReadFile("embed/master/holidays_rules.json")
	if err != nil {
		return err
	}
	var rules struct{ Regular [][2]string `json:"regular"` }
	if err := json.Unmarshal(raw, &rules); err != nil {
		return err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if err := setWriteBatch(ctx, tx, batchID); err != nil {
		return err
	}
	for _, y := range []int{anchor.Year() - 1, anchor.Year()} {
		for _, h := range rules.Regular {
			if strings.Contains(h[0], "movable") || strings.HasPrefix(h[0], "last-") {
				continue
			}
			p := strings.Split(h[0], "-")
			if len(p) != 2 {
				continue
			}
			_, _ = tx.Exec(ctx, `insert into public.hr_holidays (tenant_id, holiday_date, name, holiday_type, is_paid) values ($1,$2::date,$3,'regular',true) on conflict do nothing`, tenantID, fmt.Sprintf("%d-%s-%s", y, p[0], p[1]), h[1])
		}
	}
	return tx.Commit(ctx)
}

func seedStandardPayroll(ctx context.Context, pool *pgxpool.Pool, tenantID, userID, batchID int64, anchor time.Time) error {
	start := anchor.AddDate(0, -12, 0)
	cur := time.Date(start.Year(), start.Month(), 1, 0, 0, 0, 0, anchor.Location())
	for !cur.After(anchor) {
		y, m := cur.Year(), cur.Month()
		last := time.Date(y, m+1, 0, 0, 0, 0, 0, cur.Location()).Day()
		ranges := [][3]interface{}{
			{fmt.Sprintf("SMP %04d-%02d 1st", y, m), time.Date(y, m, 1, 0, 0, 0, 0, cur.Location()), time.Date(y, m, 15, 0, 0, 0, 0, cur.Location())},
			{fmt.Sprintf("SMP %04d-%02d 2nd", y, m), time.Date(y, m, 16, 0, 0, 0, 0, cur.Location()), time.Date(y, m, last, 0, 0, 0, 0, cur.Location())},
		}
		for _, r := range ranges {
			pEnd := r[2].(time.Time)
			if pEnd.After(anchor) {
				continue
			}
			tx, err := pool.Begin(ctx)
			if err != nil {
				return err
			}
			if err := setWriteBatch(ctx, tx, batchID); err != nil {
				_ = tx.Rollback(ctx)
				return err
			}
			_, _, err = hr.RunPayrollPeriodTx(ctx, tx, tenantID, userID, r[0].(string), r[1].(time.Time), pEnd)
			if err != nil {
				_ = tx.Rollback(ctx)
				return err
			}
			if err := tx.Commit(ctx); err != nil {
				return err
			}
		}
		cur = cur.AddDate(0, 1, 0)
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	if err := setWriteBatch(ctx, tx, batchID); err != nil {
		_ = tx.Rollback(ctx)
		return err
	}
	_, _, err = hr.RunThirteenthMonthTx(ctx, tx, tenantID, userID, anchor.Year(), fmt.Sprintf("SMP 13th %d", anchor.Year()))
	if err != nil {
		_ = tx.Rollback(ctx)
		return err
	}
	return tx.Commit(ctx)
}

func seedStandardApprovals(ctx context.Context, pool *pgxpool.Pool, tenantID, userID, batchID int64) error {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if err := setWriteBatch(ctx, tx, batchID); err != nil {
		return err
	}
	actor := auth.TenantUser{TenantID: tenantID, AppUserID: userID, IsStoreAdmin: true, IsTenantOwner: true}
	rows, err := tx.Query(ctx, `select id from public.po_purchase_orders where tenant_id=$1 and sample_batch_id=$2 order by id desc limit 4`, tenantID, batchID)
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			return err
		}
		_, _ = tx.Exec(ctx, `update public.po_purchase_orders set progress_status='e_approval' where id=$1`, id)
		if err := approval.Submit(ctx, tx, actor, "po_purchase_order", id, nil); err != nil {
			return err
		}
	}
	var expID int64
	if err := tx.QueryRow(ctx, `select id from public.fin_expenses where tenant_id=$1 and sample_batch_id=$2 order by id desc limit 1`, tenantID, batchID).Scan(&expID); err == nil {
		_ = approval.Submit(ctx, tx, actor, "fin_expense", expID, nil)
	}
	return tx.Commit(ctx)
}
