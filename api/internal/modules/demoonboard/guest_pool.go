package demoonboard

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/jackc/pgx/v5"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/sampledata"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/provision"
)

func manilaToday() time.Time {
	loc, err := time.LoadLocation("Asia/Manila")
	if err != nil {
		return time.Now().UTC().Truncate(24 * time.Hour)
	}
	now := time.Now().In(loc)
	return time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, loc)
}

func (s *service) deleteStaleGuestPoolRows(ctx context.Context, anchor time.Time) ([]int64, error) {
	rows, err := s.pool.Query(ctx, `
		select id from public.tenants
		where demo_kind = 'guest'
		  and pool_status <> 'claimed'
		  and (
		    guest_pool_anchor_date is distinct from $1::date
		    or pool_status in ('warming', 'expired')
		  )`, anchor.Format("2006-01-02"))
	if err != nil {
		return nil, err
	}
	var ids []int64
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			rows.Close()
			return nil, err
		}
		ids = append(ids, id)
	}
	rows.Close()
	if len(ids) == 0 {
		return nil, nil
	}
	_, err = s.pool.Exec(ctx, `delete from public.tenants where id = any($1)`, ids)
	return ids, err
}

func (s *service) countReadyGuestPool(ctx context.Context, industry string, anchor time.Time) (int, error) {
	var n int
	err := s.pool.QueryRow(ctx, `
		select count(*)::int from public.tenants
		where demo_kind = 'guest' and pool_status = 'ready'
		  and industry_type = $1
		  and guest_pool_anchor_date = $2::date`,
		industry, anchor.Format("2006-01-02")).Scan(&n)
	return n, err
}

func (s *service) warmOneGuestPoolTenant(ctx context.Context, industry string, anchor time.Time) error {
	companyCode, err := s.newGuestCompanyCode(ctx)
	if err != nil {
		return err
	}
	anchorDate := anchor.Format("2006-01-02")
	expiresAt := time.Now().Add(48 * time.Hour) // unclaimed shelf life; claim sets 24h

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	var tenantID int64
	if err := tx.QueryRow(ctx, `
		insert into public.tenants (
		  company_name, company_code, industry_type, country, currency, status,
		  is_demo, demo_kind, pool_status, demo_expires_at, guest_pool_anchor_date,
		  auto_enable_all_modules
		) values (
		  $1, $2, $3, 'PH', 'PHP', 'active',
		  true, 'guest', 'warming', $4, $5::date, true
		) returning id`,
		"Practice store (warming)", companyCode, industry, expiresAt, anchorDate).Scan(&tenantID); err != nil {
		return err
	}

	if err := provision.SeedTenantDefaults(ctx, tx, tenantID); err != nil {
		return err
	}

	var placeholderUserID int64
	if err := tx.QueryRow(ctx, `
		insert into public.users (tenant_id, email, full_name, status, tenant_role)
		values ($1, $2, 'Pool placeholder', 'active', 'store_admin')
		returning id`,
		tenantID, fmt.Sprintf("pool-%d@guest.demo.example", tenantID)).Scan(&placeholderUserID); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx,
		`update public.tenants set owner_user_id = $2, updated_at = now() where id = $1`,
		tenantID, placeholderUserID); err != nil {
		return err
	}

	if _, err := tx.Exec(ctx, `
		insert into public.tenant_modules (tenant_id, module_code, is_enabled)
		select $1, module_code, true from public.module_registry where tenant_enableable = true
		on conflict (tenant_id, module_code) do update set is_enabled = true, disabled_at = null`,
		tenantID); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `select public.seed_tenant_base_config($1)`, tenantID); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `select public.seed_ph_sme_chart_of_accounts($1)`, tenantID); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `
		insert into public.tenant_process_policies (
		  tenant_id,
		  accounts_auto_post_or, accounts_auto_post_pv,
		  accounts_auto_post_sales, accounts_auto_post_purchase,
		  inventory_require_stock_adjustment_approval,
		  inventory_gl_hybrid_enabled,
		  legacy_combined_so_release,
		  quotation_require_attachment, sales_order_require_attachment,
		  sales_require_attachment, purchase_order_require_attachment,
		  supplier_invoice_require_attachment
		) values ($1, true, true, true, true, true, false, false, false, false, false, false, false)
		on conflict (tenant_id) do nothing`, tenantID); err != nil {
		return err
	}

	if err := tx.Commit(ctx); err != nil {
		return err
	}

	idemKey := fmt.Sprintf("guest-pool-%d", tenantID)
	if _, err := sampledata.LoadStandardForGuestPool(ctx, s.pool, s.cfg, tenantID, placeholderUserID, idemKey); err != nil {
		_, _ = s.pool.Exec(ctx, `
			update public.tenants set pool_status = 'expired', updated_at = now() where id = $1`, tenantID)
		return err
	}

	_, err = s.pool.Exec(ctx, `
		update public.tenants
		set pool_status = 'ready',
		    company_name = 'Practice store',
		    updated_at = now()
		where id = $1`, tenantID)
	return err
}

func (s *service) newGuestCompanyCode(ctx context.Context) (string, error) {
	for i := 0; i < 8; i++ {
		code, err := s.newCompanyCode(ctx)
		if err != nil {
			return "", err
		}
		// Prefer GUEST- prefix for support / UX heuristics in the web app.
		guestCode := "GUEST-" + code[len("DEMO-"):]
		var exists bool
		if err := s.pool.QueryRow(ctx,
			`select exists(select 1 from public.tenants where company_code = $1)`, guestCode).Scan(&exists); err != nil {
			return "", err
		}
		if !exists {
			return guestCode, nil
		}
	}
	return "", errCodeExhausted
}

func (s *service) refillGuestPool(ctx context.Context) (map[string]any, error) {
	if !s.cfg.GuestDemoEnabled {
		return map[string]any{"skipped": true, "reason": "disabled"}, nil
	}
	if !s.cfg.SampleDataEngineEnabled {
		return nil, fmt.Errorf("sample data engine disabled (set SAMPLE_DATA_ENGINE_ENABLED=true)")
	}
	anchor := manilaToday()
	industry := s.cfg.GuestPoolIndustry
	target := s.cfg.GuestPoolSize
	if target < 1 {
		target = 5
	}

	if _, err := s.deleteStaleGuestPoolRows(ctx, anchor); err != nil {
		return nil, err
	}
	ready, err := s.countReadyGuestPool(ctx, industry, anchor)
	if err != nil {
		return nil, err
	}
	created := 0
	failures := 0
	for ready+created < target {
		if err := s.warmOneGuestPoolTenant(ctx, industry, anchor); err != nil {
			log.Printf("demoonboard: guest pool warm: %v", err)
			failures++
			if failures >= 3 {
				break
			}
			continue
		}
		created++
	}
	return map[string]any{
		"anchor_date":   anchor.Format("2006-01-02"),
		"industry":      industry,
		"ready_before":  ready,
		"created":       created,
		"target":        target,
	}, nil
}

type claimedGuest struct {
	TenantID    int64
	CompanyCode string
	AuthUserID  string
	Email       string
	UserID      int64
}

func (s *service) claimReadyGuestTenant(ctx context.Context, anchor time.Time, authUserID, email, fullName string) (*claimedGuest, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	var tenantID int64
	var companyCode string
	err = tx.QueryRow(ctx, `
		update public.tenants t
		set pool_status = 'claimed',
		    demo_expires_at = now() + interval '24 hours',
		    guest_auth_user_id = $3::uuid,
		    updated_at = now()
		where t.id = (
		  select id from public.tenants
		  where demo_kind = 'guest' and pool_status = 'ready'
		    and guest_pool_anchor_date = $1::date
		    and industry_type = $2
		  order by id
		  for update skip locked
		  limit 1
		)
		returning t.id, t.company_code`,
		anchor.Format("2006-01-02"), s.cfg.GuestPoolIndustry, nullUUID(authUserID)).Scan(&tenantID, &companyCode)
	if err == pgx.ErrNoRows {
		return nil, errGuestPoolEmpty
	}
	if err != nil {
		return nil, err
	}

	var placeholderID int64
	err = tx.QueryRow(ctx, `select owner_user_id from public.tenants where id = $1`, tenantID).Scan(&placeholderID)
	if err != nil {
		return nil, err
	}

	// Insert the real owner first. Deleting the pool placeholder while tenants.owner_user_id
	// still points at it aborts the transaction (FK) and every later statement returns 25P02.
	var userID int64
	if err := tx.QueryRow(ctx, `
		insert into public.users
		  (tenant_id, auth_user_id, email, full_name, status, tenant_role)
		values ($1, $2::uuid, $3, $4, 'active', 'store_admin')
		returning id`,
		tenantID, authUserID, email, fullName).Scan(&userID); err != nil {
		return nil, err
	}
	if _, err := tx.Exec(ctx,
		`update public.tenants set owner_user_id = $2, updated_at = now() where id = $1`,
		tenantID, userID); err != nil {
		return nil, err
	}
	if placeholderID > 0 && placeholderID != userID {
		_, _ = tx.Exec(ctx, `
			update public.sample_batches
			set requested_by_user_id = $3
			where tenant_id = $1 and requested_by_user_id = $2`,
			tenantID, placeholderID, userID)
		if _, err := tx.Exec(ctx,
			`delete from public.users where id = $1 and tenant_id = $2`,
			placeholderID, tenantID); err != nil {
			return nil, fmt.Errorf("remove pool placeholder user: %w", err)
		}
	}
	if _, err := tx.Exec(ctx, `
		insert into public.user_active_tenant (auth_user_id, tenant_id)
		values ($1::uuid, $2)
		on conflict (auth_user_id) do update set tenant_id = excluded.tenant_id, updated_at = now()`,
		authUserID, tenantID); err != nil {
		return nil, err
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	return &claimedGuest{
		TenantID: tenantID, CompanyCode: companyCode, AuthUserID: authUserID,
		Email: email, UserID: userID,
	}, nil
}

func nullUUID(s string) any {
	if s == "" {
		return nil
	}
	return s
}