package sampledata

import (
	"context"
	"crypto/md5"
	"encoding/hex"
	"fmt"
	"os"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/config"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/provision"
)

func testPool(t *testing.T) *pgxpool.Pool {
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

func testService(pool *pgxpool.Pool) *Service {
	return &Service{
		Pool: pool,
		Cfg: config.Config{
			SampleDataEngineEnabled: true,
			SampleGuardEnabled:      true,
			DemoLeadgenTenantCode:   "BLUEARM",
			CmsPublicTenantCode:     "BLUEARM",
		},
	}
}

func createSampleTenant(t *testing.T, pool *pgxpool.Pool, code string) (tenantID, userID int64) {
	t.Helper()
	ctx := context.Background()
	code = fmt.Sprintf("%s%d", code, time.Now().UnixNano()%1_000_000)
	err := pool.QueryRow(ctx, `
		insert into public.tenants (company_name, company_code) values ($1, $2) returning id`,
		"Sample test "+code, code).Scan(&tenantID)
	if err != nil {
		t.Fatal(err)
	}
	if err := provision.SeedTenantDefaults(ctx, pool, tenantID); err != nil {
		t.Fatal(err)
	}
	if _, err := pool.Exec(ctx, `select public.seed_tenant_base_config($1)`, tenantID); err != nil {
		t.Fatal(err)
	}
	if _, err := pool.Exec(ctx, `select public.seed_ph_sme_chart_of_accounts($1)`, tenantID); err != nil {
		t.Fatal(err)
	}
	if _, err := pool.Exec(ctx, `
		insert into public.tenant_process_policies (
		  tenant_id, accounts_auto_post_or, accounts_auto_post_pv,
		  accounts_auto_post_sales, accounts_auto_post_purchase,
		  purchase_require_po_approval, purchase_require_gr_before_supplier_invoice
		) values ($1,true,true,true,true,false,false)
		on conflict (tenant_id) do nothing`, tenantID); err != nil {
		t.Fatal(err)
	}
	err = pool.QueryRow(ctx, `
		insert into public.users (tenant_id, email, full_name, tenant_role, status)
		values ($1, $2, 'Owner', 'store_admin', 'active') returning id`,
		tenantID, fmt.Sprintf("owner.%s@test.local", code)).Scan(&userID)
	if err != nil {
		t.Fatal(err)
	}
	return tenantID, userID
}

func ownerActor(tenantID, userID int64) auth.TenantUser {
	return auth.TenantUser{
		TenantID:      tenantID,
		AppUserID:     userID,
		TenantRole:    "store_admin",
		IsTenantOwner: true,
		IsStoreAdmin:  true,
	}
}

func cashierActor(tenantID, userID int64) auth.TenantUser {
	return auth.TenantUser{
		TenantID:   tenantID,
		AppUserID:  userID,
		TenantRole: "cashier",
	}
}

func tenantFingerprints(ctx context.Context, pool *pgxpool.Pool, tenantID int64) (map[string]string, error) {
	rows, err := pool.Query(ctx, `
		select table_name from information_schema.columns
		where table_schema = 'public' and column_name = 'tenant_id'
		group by table_name`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := map[string]string{}
	skipMeta := map[string]bool{
		"sample_batches": true, "sample_batch_rows": true, "sample_batch_files": true,
		"audit_logs": true,
		"fin_posting_log": true, // audit trail rows are not batch-tagged yet
		"tenant_process_policies": true,
	}
	for rows.Next() {
		var table string
		if err := rows.Scan(&table); err != nil {
			return nil, err
		}
		if skipMeta[table] {
			continue
		}
		var pk string
		err := pool.QueryRow(ctx, `
			select a.attname
			from pg_index i
			join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey)
			where i.indrelid = $1::regclass and i.indisprimary
			limit 1`, "public."+table).Scan(&pk)
		if err != nil {
			continue
		}
		var hasSampleCol bool
		_ = pool.QueryRow(ctx, `
			select exists (
			  select 1 from information_schema.columns
			  where table_schema='public' and table_name=$1 and column_name='sample_batch_id'
			)`, table).Scan(&hasSampleCol)
		realOnly := ""
		if hasSampleCol {
			realOnly = " and t.sample_batch_id is null"
		}
		var digest string
		q := fmt.Sprintf(`
			select coalesce(md5(string_agg(row_to_json(t)::text, '|' order by t.%s))::text, '')
			from public.%s t where t.tenant_id = $1%s`, pk, table, realOnly)
		if err := pool.QueryRow(ctx, q, tenantID).Scan(&digest); err != nil {
			continue
		}
		out[table] = digest
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	var codeSeq, dailySeq string
	_ = pool.QueryRow(ctx, `
		select coalesce(md5(string_agg(row_to_json(x)::text, '|' order by entity_type))::text,'')
		from public.tenant_code_sequences x
		where tenant_id = $1 and entity_type not like 'smp:%'`, tenantID).Scan(&codeSeq)
	_ = pool.QueryRow(ctx, `
		select coalesce(md5(string_agg(row_to_json(x)::text, '|' order by sequence_key, bucket_date))::text,'')
		from public.tenant_daily_sequences x
		where tenant_id = $1 and sequence_key not like 'smp:%'`, tenantID).Scan(&dailySeq)
	out["tenant_code_sequences"] = codeSeq
	out["tenant_daily_sequences"] = dailySeq
	return out, nil
}

func md5Hex(s string) string {
	h := md5.Sum([]byte(s))
	return hex.EncodeToString(h[:])
}

func seedRealBaseline(ctx context.Context, pool *pgxpool.Pool, tenantID int64) error {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	var locID int64
	if err := tx.QueryRow(ctx, `
		insert into public.inv_locations (tenant_id, location_code, location_name, location_type, production_process, status)
		values ($1,'RL001','Real Loc','location','service','active') returning id`, tenantID).Scan(&locID); err != nil {
		return err
	}
	for i := 1; i <= 3; i++ {
		_, err := tx.Exec(ctx, `
			insert into public.inv_items (tenant_id, item_code, item_name, purchase_price, sales_price, vip_price, status)
			values ($1, $2, $3, 10,12,11,'active')`,
			tenantID, fmt.Sprintf("RI%03d", i), fmt.Sprintf("Real Item %d", i))
		if err != nil {
			return err
		}
	}
	for i := 1; i <= 2; i++ {
		_, err := tx.Exec(ctx, `
			insert into public.inv_partners (tenant_id, partner_code, partner_kind, company_name, status)
			values ($1,$2,'customer',$3,'active')`,
			tenantID, fmt.Sprintf("RP%03d", i), fmt.Sprintf("Real Partner %d", i))
		if err != nil {
			return err
		}
	}
	var partnerID, taxID, itemID int64
	_ = tx.QueryRow(ctx, `select id from public.inv_partners where tenant_id=$1 order by id limit 1`, tenantID).Scan(&partnerID)
	_ = tx.QueryRow(ctx, `select id from public.quo_tax_types where tenant_id=$1 order by id limit 1`, tenantID).Scan(&taxID)
	_ = tx.QueryRow(ctx, `select id from public.inv_items where tenant_id=$1 order by id limit 1`, tenantID).Scan(&itemID)
	if taxID == 0 {
		_ = tx.QueryRow(ctx, `
			insert into public.quo_tax_types (tenant_id, tax_code, name, tax_mode, rate_percent, status)
			values ($1,'RTAX1','Real tax','included',12,'active') returning id`, tenantID).Scan(&taxID)
	}
	var salesID int64
	if err := tx.QueryRow(ctx, `
		insert into public.sa_sales (
		  tenant_id, order_date, date_seq, sales_no, tax_type_id, partner_id, location_id,
		  progress_status, subtotal, tax_total, grand_total
		) values ($1, current_date, 1, 'RINV-001', $2, $3, $4, 'unconfirmed', 100, 0, 100)
		returning id`, tenantID, taxID, partnerID, locID).Scan(&salesID); err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `
		insert into public.sa_sales_lines (sales_id, line_no, item_id, qty, unit_non_vat, non_vat_total, line_total)
		values ($1,1,$2,1,100,100,100)`, salesID, itemID)
	if err != nil {
		return err
	}
	var jeID int64
	if err := tx.QueryRow(ctx, `
		insert into public.fin_journal_entries (tenant_id, entry_date, entry_no, status, remarks)
		values ($1, current_date, 'RJE-001', 'posted', 'Real JE') returning id`, tenantID).Scan(&jeID); err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `
		insert into public.fin_journal_entry_lines (journal_entry_id, line_no, debit, credit, remarks)
		values ($1,1,100,0,'debit'),($1,2,0,100,'credit')`, jeID)
	if err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `
		insert into public.inv_item_location_balances (tenant_id, item_id, location_id, qty_on_hand)
		values ($1,$2,$3,5) on conflict (tenant_id, item_id, location_id) do update set qty_on_hand = 5`,
		tenantID, itemID, locID)
	if err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `
		insert into public.tenant_code_sequences (tenant_id, entity_type, last_value)
		values ($1,'item',3) on conflict do nothing`, tenantID)
	if err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func waitBatchStatus(ctx context.Context, pool *pgxpool.Pool, tenantID int64, want string, tries int) error {
	for i := 0; i < tries; i++ {
		var status string
		err := pool.QueryRow(ctx, `
			select status from public.sample_batches where tenant_id=$1 order by id desc limit 1`, tenantID).Scan(&status)
		if err == nil && status == want {
			return nil
		}
		time.Sleep(100 * time.Millisecond)
	}
	return fmt.Errorf("batch did not reach %s", want)
}