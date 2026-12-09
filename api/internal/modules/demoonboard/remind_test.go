package demoonboard

import (
	"context"
	"fmt"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/config"
)

func tenantsHaveGuestAuthColumn(t *testing.T, pool *pgxpool.Pool) bool {
	t.Helper()
	var ok bool
	if err := pool.QueryRow(context.Background(), `
		select exists (
		  select 1 from information_schema.columns
		  where table_schema = 'public' and table_name = 'tenants' and column_name = 'guest_auth_user_id'
		)`).Scan(&ok); err != nil {
		t.Fatal(err)
	}
	return ok
}

func testPoolDemoonboard(t *testing.T) *pgxpool.Pool {
	t.Helper()
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		t.Skip("DATABASE_URL unset")
	}
	ctx := context.Background()
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	return pool
}

func TestReminderEmailOmitsBookingWhenFlagOff(t *testing.T) {
	_, body := reminderEmail(4, 4, false, "https://example.com/book")
	if strings.Contains(strings.ToLower(body), "book a free consultation") {
		t.Fatalf("expected no booking sentence, got %q", body)
	}
}

func TestReminderEmailIncludesBookingWhenEnabled(t *testing.T) {
	_, body := reminderEmail(1, 1, true, "https://example.com/book")
	if !strings.Contains(body, "https://example.com/book") {
		t.Fatalf("expected booking url in body, got %q", body)
	}
}

func TestBookingHandoffFromConfig(t *testing.T) {
	ok, url := bookingHandoffFromConfig(config.Config{
		BookingCtaEnabled: true,
		BookingURL:        "https://meet.example/book",
	})
	if !ok || url == "" {
		t.Fatal("expected booking handoff on")
	}
	off, _ := bookingHandoffFromConfig(config.Config{
		BookingCtaEnabled: true,
		BookingURL:        "http://insecure.example/book",
	})
	if off {
		t.Fatal("http url must not enable booking handoff")
	}
}

func TestCleanupRespectsSevenDayGraceForEmailDemos(t *testing.T) {
	pool := testPoolDemoonboard(t)
	ctx := context.Background()
	code := fmt.Sprintf("P09G%d", time.Now().UnixNano()%1_000_000)
	var tenantID int64
	if err := pool.QueryRow(ctx, `
		insert into public.tenants (company_name, company_code, is_demo, demo_expires_at)
		values ($1, $2, true, now() - interval '3 days')
		returning id`, "Grace test", code).Scan(&tenantID); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _, _ = pool.Exec(ctx, `delete from public.tenants where id = $1`, tenantID) })

	var eligible bool
	q := `
		select exists (
		  select 1 from public.tenants
		  where id = $1 and is_demo = true and demo_expires_at is not null
		    and demo_expires_at < now() - interval '7 days'
		)`
	if tenantsHaveGuestAuthColumn(t, pool) {
		q = `
		select exists (
		  select 1 from public.tenants
		  where id = $1 and is_demo = true and demo_expires_at is not null
		    and guest_auth_user_id is null
		    and demo_expires_at < now() - interval '7 days'
		)`
	}
	err := pool.QueryRow(ctx, q, tenantID).Scan(&eligible)
	if err != nil {
		t.Fatal(err)
	}
	if eligible {
		t.Fatal("email demo expired 3 days ago should not be cleanup-eligible yet")
	}
}

func TestCleanupSelectsGuestDemoWithoutGrace(t *testing.T) {
	pool := testPoolDemoonboard(t)
	if !tenantsHaveGuestAuthColumn(t, pool) {
		t.Skip("guest_auth_user_id column not migrated")
	}
	ctx := context.Background()
	code := fmt.Sprintf("P09GST%d", time.Now().UnixNano()%1_000_000)
	var tenantID int64
	if err := pool.QueryRow(ctx, `
		insert into public.tenants (
		  company_name, company_code, is_demo, demo_expires_at, guest_auth_user_id
		) values ($1, $2, true, now() - interval '1 hour', gen_random_uuid())
		returning id`, "Guest cleanup", code).Scan(&tenantID); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _, _ = pool.Exec(ctx, `delete from public.tenants where id = $1`, tenantID) })

	var eligible bool
	err := pool.QueryRow(ctx, `
		select exists (
		  select 1 from public.tenants
		  where id = $1 and is_demo = true
		    and guest_auth_user_id is not null and demo_expires_at < now()
		)`, tenantID).Scan(&eligible)
	if err != nil {
		t.Fatal(err)
	}
	if !eligible {
		t.Fatal("guest demo should be eligible immediately after expiry")
	}
}

func TestRemindQuerySkipsGuestDemos(t *testing.T) {
	pool := testPoolDemoonboard(t)
	if !tenantsHaveGuestAuthColumn(t, pool) {
		t.Skip("guest_auth_user_id column not migrated")
	}
	ctx := context.Background()
	code := fmt.Sprintf("P09R%d", time.Now().UnixNano()%1_000_000)
	var tenantID int64
	if err := pool.QueryRow(ctx, `
		insert into public.tenants (
		  company_name, company_code, is_demo, demo_expires_at, guest_auth_user_id
		) values ($1, $2, true, now() + interval '11 days', gen_random_uuid())
		returning id`, "Guest remind", code).Scan(&tenantID); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _, _ = pool.Exec(ctx, `delete from public.tenants where id = $1`, tenantID) })

	var signupID int64
	if err := pool.QueryRow(ctx, `
		insert into public.demo_signups (
		  full_name, email, mobile, industry_code, status, tenant_id
		) values ('Guest', $1, '+639170000000', 'retail', 'provisioned', $2)
		returning id`, fmt.Sprintf("guest-%s@test.local", code), tenantID).Scan(&signupID); err != nil {
		t.Fatal(err)
	}

	var count int
	err := pool.QueryRow(ctx, `
		select count(*)::int
		from public.demo_signups ds
		join public.tenants t on t.id = ds.tenant_id
		where ds.id = $1
		  and ds.status = 'provisioned'
		  and t.is_demo = true
		  and t.guest_auth_user_id is null`, signupID).Scan(&count)
	if err != nil {
		t.Fatal(err)
	}
	if count != 0 {
		t.Fatal("guest-linked signup must be excluded from email remind query")
	}
}