package pos

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/secguard"
)

// validateCartQtyPrice rejects non-positive quantities and negative prices.
// Returns a field→message map suitable for response.Validation.
func validateCartQtyPrice(qty, unitPrice float64) map[string]string {
	out := map[string]string{}
	if qty <= 0 {
		out["qty"] = "Quantity must be at least 1."
	}
	if unitPrice < 0 {
		out["unit_price"] = "Price cannot be negative."
	}
	if len(out) == 0 {
		return nil
	}
	return out
}

// notePriceOverrideBelowList logs when the cart unit price is below the item sales_price.
// Behavior is controlled by SECGUARD_POS_PRICE_OVERRIDE (default log). Enforce does not
// block yet — manager approval UX is a later phase.
func notePriceOverrideBelowList(ctx context.Context, pool *pgxpool.Pool, tenantID, itemID int64, unitPrice float64) {
	mode := secguard.FromEnv("SECGUARD_POS_PRICE_OVERRIDE", secguard.Log)
	if !mode.ShouldLog() || itemID <= 0 {
		return
	}
	var list float64
	err := pool.QueryRow(ctx, `
		select coalesce(sales_price, 0)::float8
		from public.inv_items
		where id = $1 and tenant_id = $2 and deleted_at is null`,
		itemID, tenantID).Scan(&list)
	if err != nil || list <= 0 {
		return
	}
	if unitPrice+1e-9 >= list {
		return
	}
	secguard.WouldBlock(mode, "pos_price_override",
		fmt.Sprintf("tenant_id=%d item_id=%d unit_price=%g list_price=%g", tenantID, itemID, unitPrice, list))
}
