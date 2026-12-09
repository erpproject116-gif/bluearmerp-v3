package finance

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/financedefaults"
)

// MustEWTPayableCodeTx resolves the expanded withholding tax payable account code.
func MustEWTPayableCodeTx(ctx context.Context, tx pgx.Tx, tenantID int64) string {
	return mustEWTPayableCode(ctx, tx, tenantID)
}

// PostOfficialReceiptCashTx posts Dr cash / Cr A/R for a simple official receipt.
func PostOfficialReceiptCashTx(ctx context.Context, tx pgx.Tx, tenantID, receiptID int64, receiptDate time.Time, partnerID int64, amount float64) error {
	arID, err := financedefaults.ResolveByRole(ctx, tx, tenantID, financedefaults.RoleReceivable)
	if err != nil {
		return err
	}
	var arCode string
	if err := tx.QueryRow(ctx, `
		select account_code from public.fin_accounts where id=$1 and tenant_id=$2`, arID, tenantID).Scan(&arCode); err != nil {
		return err
	}
	partner := partnerID
	lines := []journalLineBody{{
		LineNo:             1,
		DepositAccountCode: "1020",
		GLAccountCode:      arCode,
		PartnerID:          &partner,
		Amount:             amount,
	}}
	ev := withEntryDate(buildORPostingEvent(tenantID, receiptID, lines), receiptDate)
	_, err = postWithJournalPoster(ctx, tx, tenantID, ev)
	return err
}

// PostPaymentVoucherAPTx posts Dr A/P / Cr bank for a supplier payment application.
func PostPaymentVoucherAPTx(ctx context.Context, tx pgx.Tx, tenantID, pvID int64, paymentDate time.Time, partnerID int64, amount float64) error {
	apID, err := financedefaults.ResolveByRole(ctx, tx, tenantID, financedefaults.RolePayable)
	if err != nil {
		return err
	}
	var apCode string
	if err := tx.QueryRow(ctx, `
		select account_code from public.fin_accounts where id=$1 and tenant_id=$2`, apID, tenantID).Scan(&apCode); err != nil {
		return err
	}
	ewt := mustEWTPayableCode(ctx, tx, tenantID)
	ev := withEntryDate(buildPVPostingEvent(tenantID, pvID, partnerID, amount, 0, "bank_transfer", apCode, ewt), paymentDate)
	_, err = postWithJournalPoster(ctx, tx, tenantID, ev)
	return err
}