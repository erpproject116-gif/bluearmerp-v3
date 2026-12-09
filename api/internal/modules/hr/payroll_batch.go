package hr

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

func RunPayrollPeriodTx(ctx context.Context, tx pgx.Tx, tenantID, userID int64, label string, periodStart, periodEnd time.Time) (int64, int64, error) {
	var periodID int64
	if periodEnd.Before(periodStart) {
		return 0, 0, fmt.Errorf("period end before start")
	}
	label = strings.TrimSpace(label)
	if label == "" {
		label = periodStart.Format("2006-01-02") + ".." + periodEnd.Format("2006-01-02")
	}
	var overlap string
	err := tx.QueryRow(ctx, `select period_label from public.hr_pay_periods where tenant_id=$1 and period_start<=$3::date and period_end>=$2::date limit 1`, tenantID, periodStart, periodEnd).Scan(&overlap)
	if err == nil {
		return 0, 0, fmt.Errorf("overlap %s", overlap)
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return 0, 0, err
	}
	if err := tx.QueryRow(ctx, `insert into public.hr_pay_periods (tenant_id, period_label, period_start, period_end) values ($1,$2,$3,$4) returning id`, tenantID, label, periodStart, periodEnd).Scan(&periodID); err != nil {
		return 0, 0, err
	}
	rows, err := tx.Query(ctx, `select id, employee_no, full_name, base_salary::float8 from public.hr_employees where tenant_id=$1 and status='active' and base_salary>0 order by full_name`, tenantID)
	if err != nil {
		return 0, 0, err
	}
	defer rows.Close()
	var gross, net, er float64
	var n int
	for rows.Next() {
		var id int64
		var no, name string
		var sal float64
		if err := rows.Scan(&id, &no, &name, &sal); err != nil {
			return 0, 0, err
		}
		d, err := buildEmployeePayslipDraft(ctx, tx, tenantID, id, no, name, sal, periodStart, periodEnd)
		if err != nil {
			return 0, 0, err
		}
		var slip int64
		if err := tx.QueryRow(ctx, `insert into public.hr_payslips (tenant_id, pay_period_id, employee_id, gross_pay, deductions, net_pay, status) values ($1,$2,$3,$4,$5,$6,'draft') returning id`, tenantID, periodID, id, d.GrossPay, d.Deductions, d.NetPay).Scan(&slip); err != nil {
			return 0, 0, err
		}
		for _, ln := range d.Lines {
			if _, err := tx.Exec(ctx, `insert into public.hr_payslip_lines (payslip_id, line_no, line_type, line_code, description, amount) values ($1,$2,$3,$4,$5,$6)`, slip, ln.LineNo, ln.LineType, ln.LineCode, ln.Description, ln.Amount); err != nil {
				return 0, 0, err
			}
		}
		gross += d.GrossPay
		net += d.NetPay
		er += d.EmployerShare
		n++
	}
	if n == 0 {
		return 0, 0, fmt.Errorf("no employees")
	}
	je, err := postPayrollAccrualJE(ctx, tx, tenantID, periodID, roundMoney(gross), roundMoney(er), roundMoney(net), userID)
	if err != nil {
		return 0, 0, err
	}
	if _, err := tx.Exec(ctx, `update public.hr_payslips set status='posted', journal_entry_id=$3 where pay_period_id=$1 and tenant_id=$2`, periodID, tenantID, je); err != nil {
		return 0, 0, err
	}
	if _, err := tx.Exec(ctx, `update public.hr_pay_periods set status='processed' where id=$1`, periodID); err != nil {
		return 0, 0, err
	}
	return periodID, je, nil
}

func RunThirteenthMonthTx(ctx context.Context, tx pgx.Tx, tenantID, userID int64, year int, label string) (int64, int64, error) {
	rs, err := computeThirteenthRows(ctx, tx, tenantID, year)
	if err != nil || len(rs) == 0 {
		return 0, 0, fmt.Errorf("13th: %w", err)
	}
	if strings.TrimSpace(label) == "" {
		label = fmt.Sprintf("13th Month %d", year)
	}
	var pid int64
	start := time.Date(year, 12, 1, 0, 0, 0, 0, time.UTC)
	end := time.Date(year, 12, 31, 0, 0, 0, 0, time.UTC)
	if err := tx.QueryRow(ctx, `insert into public.hr_pay_periods (tenant_id, period_label, period_start, period_end, run_type) values ($1,$2,$3,$4,'thirteenth') returning id`, tenantID, label, start, end).Scan(&pid); err != nil {
		return 0, 0, err
	}
	var total float64
	for _, row := range rs {
		var slip int64
		if err := tx.QueryRow(ctx, `insert into public.hr_payslips (tenant_id, pay_period_id, employee_id, gross_pay, deductions, net_pay, status) values ($1,$2,$3,$4,0,$4,'draft') returning id`, tenantID, pid, row.EmployeeID, row.Amount).Scan(&slip); err != nil {
			return 0, 0, err
		}
		if _, err := tx.Exec(ctx, `insert into public.hr_payslip_lines (payslip_id, line_no, line_type, line_code, description, amount) values ($1,1,'earning','THIRTEENTH',$2,$3)`, slip, label, row.Amount); err != nil {
			return 0, 0, err
		}
		total += row.Amount
	}
	je, err := postPayrollAccrualJE(ctx, tx, tenantID, pid, roundMoney(total), 0, roundMoney(total), userID)
	if err != nil {
		return 0, 0, err
	}
	_, _ = tx.Exec(ctx, `update public.hr_payslips set status='posted', journal_entry_id=$3 where pay_period_id=$1 and tenant_id=$2`, pid, tenantID, je)
	_, _ = tx.Exec(ctx, `update public.hr_pay_periods set status='processed' where id=$1`, pid)
	return pid, je, nil
}
