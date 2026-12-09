package outbox

import (
	"context"
	"encoding/json"
	"log"

	"github.com/jackc/pgx/v5"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/tenantguard"
)

// EnqueueTx inserts a pending outbox row in the same transaction as business data.
func EnqueueTx(ctx context.Context, tx pgx.Tx, tenantID int64, eventType, idempotencyKey string, payload any) error {
	if tenantguard.IsDemo(ctx, tx, tenantID) {
		log.Printf("outbox: skip enqueue demo tenant %d event=%s", tenantID, eventType)
		return nil
	}
	raw, err := json.Marshal(payload)
	if err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `
		insert into public.outbox_events (tenant_id, event_type, idempotency_key, payload)
		values ($1, $2, $3, $4)
		on conflict (tenant_id, idempotency_key) do nothing`,
		tenantID, eventType, idempotencyKey, raw)
	return err
}
