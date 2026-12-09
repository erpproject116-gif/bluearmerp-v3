package sampledata

import (
	"context"

	"github.com/jackc/pgx/v5"
)

func ensureSampleCurrency(ctx context.Context, tx pgx.Tx, tenantID int64) (int64, error) {
	var id int64
	err := tx.QueryRow(ctx, `
		insert into public.quo_currencies (tenant_id, currency_code, name, symbol, is_default, status)
		values ($1,'SMPPHP','Sample PHP','PHP',false,'active')
		on conflict (tenant_id, currency_code) do update set name = excluded.name
		returning id`, tenantID).Scan(&id)
	return id, err
}