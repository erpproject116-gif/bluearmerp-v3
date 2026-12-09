package outbound

import (
	"context"
	"os"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
)

func TestEmitSkipsDemoTenant(t *testing.T) {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		t.Skip("DATABASE_URL unset")
	}

	ctx := context.Background()
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatalf("pool: %v", err)
	}
	defer pool.Close()

	var demoID int64
	err = pool.QueryRow(ctx, `select id from public.tenants where is_demo = true order by id limit 1`).Scan(&demoID)
	if err != nil {
		t.Skipf("no demo tenant: %v", err)
	}

	var endpointID int64
	err = pool.QueryRow(ctx, `
		insert into public.tenant_outbound_webhook_endpoints
		  (tenant_id, target_url, signing_secret, is_active, event_filter)
		values ($1, 'https://example.com/hooks/demo', 'test-secret', true, '[]'::jsonb)
		returning id`, demoID).Scan(&endpointID)
	if err != nil {
		t.Fatalf("insert endpoint: %v", err)
	}
	t.Cleanup(func() {
		_, _ = pool.Exec(context.Background(), `delete from public.tenant_outbound_webhook_endpoints where id = $1`, endpointID)
		_, _ = pool.Exec(context.Background(), `delete from public.tenant_outbound_webhook_deliveries where endpoint_id = $1`, endpointID)
	})

	Emit(ctx, pool, demoID, "booking.created", map[string]any{"probe": true})

	var n int
	err = pool.QueryRow(ctx, `
		select count(*)::int from public.tenant_outbound_webhook_deliveries
		where tenant_id = $1 and endpoint_id = $2`, demoID, endpointID).Scan(&n)
	if err != nil {
		t.Fatalf("count deliveries: %v", err)
	}
	if n != 0 {
		t.Fatalf("expected zero webhook deliveries for demo tenant, got %d", n)
	}
}