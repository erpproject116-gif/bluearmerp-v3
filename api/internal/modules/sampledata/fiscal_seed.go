package sampledata

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
)

func ensureFiscalCalendar(ctx context.Context, tx pgx.Tx, tenantID int64, anchor time.Time, historyMonths int) error {
	if historyMonths <= 0 {
		historyMonths = 3
	}
	years := []int{anchor.Year() - 1, anchor.Year()}
	windowStart := anchor.AddDate(0, -historyMonths, -7)
	for _, y := range years {
		code := fmt.Sprintf("%d", y)
		start := time.Date(y, 1, 1, 0, 0, 0, 0, time.UTC)
		end := time.Date(y, 12, 31, 0, 0, 0, 0, time.UTC)
		var fyID int64
		yearName := fmt.Sprintf("Calendar %d", y)
		err := tx.QueryRow(ctx, `
			insert into public.fin_fiscal_years (tenant_id, year_code, year_name, start_date, end_date, is_active, is_closed)
			values ($1,$2,$3,$4::date,$5::date,true,false)
			on conflict (tenant_id, year_code) do update set start_date = excluded.start_date, end_date = excluded.end_date, year_name = excluded.year_name
			returning id`, tenantID, code, yearName, start.Format("2006-01-02"), end.Format("2006-01-02")).Scan(&fyID)
		if err != nil {
			return err
		}
		cur := time.Date(y, 1, 1, 0, 0, 0, 0, time.UTC)
		for cur.Year() == y {
			pStart := cur
			pEnd := cur.AddDate(0, 1, -1)
			if pEnd.After(end) {
				pEnd = end
			}
			closed := pEnd.Before(windowStart)
			periodCode := cur.Format("2006-01")
			_, err := tx.Exec(ctx, `
				insert into public.fin_fiscal_periods (
				  tenant_id, fiscal_year_id, period_code, period_name, start_date, end_date, is_closed
				) values ($1,$2,$3,$4,$5::date,$6::date,$7)
				on conflict (tenant_id, period_code) do update set is_closed = excluded.is_closed`,
				tenantID, fyID, periodCode, cur.Format("Jan 2006"), pStart.Format("2006-01-02"), pEnd.Format("2006-01-02"), closed)
			if err != nil {
				return err
			}
			cur = cur.AddDate(0, 1, 0)
		}
	}
	return nil
}