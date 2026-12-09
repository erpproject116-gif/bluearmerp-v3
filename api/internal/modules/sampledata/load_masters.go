package sampledata

import (
	"context"
	"encoding/csv"
	"errors"
	"fmt"
	"io"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

func smpMasterCode(code string) string {
	code = strings.TrimSpace(code)
	if strings.HasPrefix(strings.ToUpper(code), "SMP-") {
		return code
	}
	return "SMP-" + code
}

func smpTaxCode(code string) string {
	code = strings.TrimSpace(code)
	m := map[string]string{
		"VAT12-INC": "SV12I",
		"VAT12-EXC": "SV12E",
		"VAT-EXEMPT": "SVX12",
		"ZERO-RATED": "SZR12",
		"NON-VAT":   "SNVAT",
	}
	if v, ok := m[code]; ok {
		return v
	}
	c := smpMasterCode(code)
	if len(c) > 5 {
		return c[len(c)-5:]
	}
	return c
}

func readMasterCSV(name string) ([][]string, error) {
	f, err := masterFS.Open("embed/master/" + name)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	r := csv.NewReader(f)
	r.TrimLeadingSpace = true
	var rows [][]string
	for {
		rec, err := r.Read()
		if err == io.EOF {
			break
		}
		if err != nil {
			return nil, err
		}
		rows = append(rows, rec)
	}
	if len(rows) < 2 {
		return nil, fmt.Errorf("%s: no data rows", name)
	}
	return rows, nil
}

func headerIndex(header []string) map[string]int {
	m := make(map[string]int, len(header))
	for i, h := range header {
		m[strings.TrimSpace(strings.ToLower(h))] = i
	}
	return m
}

func anchorDateManila() time.Time {
	loc, err := time.LoadLocation("Asia/Manila")
	if err != nil {
		loc = time.FixedZone("Asia/Manila", 8*3600)
	}
	now := time.Now().In(loc)
	return time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, loc)
}

func setWriteBatch(ctx context.Context, tx pgx.Tx, batchID int64) error {
	_, err := tx.Exec(ctx, `select set_config('app.sample_write_batch', $1, true)`, strconv.FormatInt(batchID, 10))
	return err
}

func loadTaxTypes(ctx context.Context, tx pgx.Tx, tenantID int64) (int, error) {
	rows, err := readMasterCSV("tax_types.csv")
	if err != nil {
		return 0, err
	}
	idx := headerIndex(rows[0])
	var n int
	for _, rec := range rows[1:] {
		code := smpTaxCode(rec[idx["tax_code"]])
		name := rec[idx["name"]]
		mode := strings.ToLower(rec[idx["tax_mode"]])
		rate, _ := strconv.ParseFloat(rec[idx["rate_percent"]], 64)
		var id int64
		err := tx.QueryRow(ctx, `
			insert into public.quo_tax_types (tenant_id, tax_code, name, tax_mode, rate_percent, status)
			values ($1,$2,$3,$4,$5,'active')
			on conflict (tenant_id, tax_code) do nothing
			returning id`, tenantID, code, name, mode, rate).Scan(&id)
		if errors.Is(err, pgx.ErrNoRows) {
			continue
		}
		if err != nil {
			return n, err
		}
		n++
	}
	return n, nil
}

func loadCategories(ctx context.Context, tx pgx.Tx, tenantID int64, tier string) (map[string]int64, int, error) {
	rows, err := readMasterCSV("products.csv")
	if err != nil {
		return nil, 0, err
	}
	idx := headerIndex(rows[0])
	seen := map[string]struct{}{}
	out := map[string]int64{}
	var n int
	for _, rec := range rows[1:] {
		if tier == "lite" && n >= 12 {
			break
		}
		cat := rec[idx["category_code"]]
		if _, ok := seen[cat]; ok {
			continue
		}
		seen[cat] = struct{}{}
		name := rec[idx["category_name"]]
		code := smpMasterCode("CAT-" + cat)
		if len(code) > 50 {
			code = code[:50]
		}
		var id int64
		err := tx.QueryRow(ctx, `
			insert into public.inv_item_categories (tenant_id, code, name, active)
			values ($1,$2,$3,true)
			on conflict (tenant_id, code) do update set name = excluded.name
			returning id`, tenantID, code, name).Scan(&id)
		if err != nil {
			return out, n, err
		}
		out[cat] = id
		n++
	}
	return out, n, nil
}

func mapLocationType(role, locType string) (string, string) {
	role = strings.ToLower(strings.TrimSpace(role))
	locType = strings.ToLower(strings.TrimSpace(locType))
	lt := "location"
	switch {
	case role == "warehouse" || locType == "factory":
		lt = "factory"
	case role == "transit":
		lt = "in_transit"
	}
	return lt, "bundle"
}

func loadLocations(ctx context.Context, tx pgx.Tx, tenantID int64) (map[string]int64, int, error) {
	rows, err := readMasterCSV("branches.csv")
	if err != nil {
		return nil, 0, err
	}
	idx := headerIndex(rows[0])
	out := map[string]int64{}
	var n int
	for _, rec := range rows[1:] {
		rawCode := rec[idx["location_code"]]
		code := smpMasterCode(rawCode)
		name := rec[idx["location_name"]]
		role := ""
		if j, ok := idx["role"]; ok {
			role = rec[j]
		}
		locType := rec[idx["location_type"]]
		lt, proc := mapLocationType(role, locType)
		var id int64
		err := tx.QueryRow(ctx, `
			insert into public.inv_locations (tenant_id, location_code, location_name, location_type, production_process, status)
			values ($1,$2,$3,$4,$5,'active')
			returning id`, tenantID, code, name, lt, proc).Scan(&id)
		if err != nil {
			return out, n, err
		}
		out[rawCode] = id
		n++
	}
	return out, n, nil
}

func loadPartnersCSV(ctx context.Context, tx pgx.Tx, tenantID int64, file, kind string, limit int) (int, error) {
	rows, err := readMasterCSV(file)
	if err != nil {
		return 0, err
	}
	idx := headerIndex(rows[0])
	var n int
	for _, rec := range rows[1:] {
		if limit > 0 && n >= limit {
			break
		}
		code := smpMasterCode(rec[idx["partner_code"]])
		name := rec[idx["company_name"]]
		status := "active"
		if j, ok := idx["status"]; ok && strings.TrimSpace(rec[j]) != "" {
			status = strings.ToLower(rec[j])
		}
		pk := kind
		if j, ok := idx["partner_kind"]; ok && strings.TrimSpace(rec[j]) != "" {
			pk = strings.ToLower(rec[j])
		}
		_, err := tx.Exec(ctx, `
			insert into public.inv_partners (tenant_id, partner_code, partner_kind, company_name, status)
			values ($1,$2,$3,$4,$5)`, tenantID, code, pk, name, status)
		if err != nil {
			return n, err
		}
		n++
	}
	return n, nil
}

func loadItems(ctx context.Context, tx pgx.Tx, tenantID int64, cats map[string]int64, tier string) (int, error) {
	rows, err := readMasterCSV("products.csv")
	if err != nil {
		return 0, err
	}
	idx := headerIndex(rows[0])
	limit := 0
	if tier == "lite" {
		limit = 15
	}
	var n int
	for _, rec := range rows[1:] {
		if limit > 0 && n >= limit {
			break
		}
		sku := rec[idx["sku"]]
		code := smpMasterCode(sku)
		name := rec[idx["item_name"]]
		pp, _ := strconv.ParseFloat(rec[idx["purchase_price"]], 64)
		sp, _ := strconv.ParseFloat(rec[idx["sales_price"]], 64)
		vp, _ := strconv.ParseFloat(rec[idx["vip_price"]], 64)
		catID := cats[rec[idx["category_code"]]]
		trackInv := strings.EqualFold(rec[idx["track_inventory"]], "true")
		trackLot := strings.EqualFold(rec[idx["track_lot"]], "true")
		trackSerial := false
		if trackLot {
			trackSerial = false
		}
		var reorder *float64
		if v, err := strconv.ParseFloat(rec[idx["reorder_level"]], 64); err == nil {
			reorder = &v
		}
		_, err := tx.Exec(ctx, `
			insert into public.inv_items (
			  tenant_id, item_code, item_name, purchase_price, sales_price, vip_price,
			  status, item_category_id, track_inventory_qty, track_lot, track_serial, reorder_level
			) values ($1,$2,$3,$4,$5,$6,'active',$7,$8,$9,$10,$11)`,
			tenantID, code, name, pp, sp, vp, nullableInt64(catID), trackInv, trackLot, trackSerial, reorder)
		if err != nil {
			return n, err
		}
		n++
	}
	return n, nil
}

func nullableInt64(v int64) any {
	if v == 0 {
		return nil
	}
	return v
}

func loadEmployees(ctx context.Context, tx pgx.Tx, tenantID int64, tier string) (int, error) {
	rows, err := readMasterCSV("employees.csv")
	if err != nil {
		return 0, err
	}
	idx := headerIndex(rows[0])
	limit := 0
	if tier == "lite" {
		limit = 8
	}
	anchor := anchorDateManila()
	var n int
	for _, rec := range rows[1:] {
		if limit > 0 && n >= limit {
			break
		}
		eno := smpMasterCode(rec[idx["employee_no"]])
		name := rec[idx["full_name"]]
		title := rec[idx["job_title"]]
		dept := rec[idx["department"]]
		status := strings.ToLower(rec[idx["status"]])
		if status == "" {
			status = "active"
		}
		switch status {
		case "resigned", "separated":
			status = "terminated"
		case "on_leave":
			status = "inactive"
		}
		salary := 0.0
		if j, ok := idx["monthly_basic"]; ok && strings.TrimSpace(rec[j]) != "" {
			salary, _ = strconv.ParseFloat(rec[j], 64)
		}
		monthsAgo := 12
		if j, ok := idx["hire_months_ago"]; ok {
			monthsAgo, _ = strconv.Atoi(rec[j])
		}
		hire := anchor.AddDate(0, -monthsAgo, 0)
		var tin, sss, ph, pi string
		for _, pair := range []struct {
			k string
			p *string
		}{
			{"tin", &tin}, {"sss_no", &sss}, {"philhealth_no", &ph}, {"pagibig_no", &pi},
		} {
			if j, ok := idx[pair.k]; ok {
				*pair.p = rec[j]
			}
		}
		_, err := tx.Exec(ctx, `
			insert into public.hr_employees (
			  tenant_id, employee_no, full_name, department, job_title, hire_date, status,
			  base_salary, tin, sss_no, philhealth_no, pagibig_no, notes
			) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'Sample dataset employee')`,
			tenantID, eno, name, dept, title, hire.Format("2006-01-02"), status,
			salary, tin, sss, ph, pi)
		if err != nil {
			return n, err
		}
		n++
	}
	return n, nil
}

func loadPriceList(ctx context.Context, tx pgx.Tx, tenantID, batchID int64) (int, error) {
	var listID int64
	err := tx.QueryRow(ctx, `
		insert into public.inv_price_lists (tenant_id, name, is_selling, is_active)
		values ($1,'SMP Standard selling',true,true)
		returning id`, tenantID).Scan(&listID)
	if err != nil {
		return 0, err
	}
	rows, err := tx.Query(ctx, `
		select id, sales_price from public.inv_items
		where tenant_id = $1 and sample_batch_id = $2`, tenantID, batchID)
	if err != nil {
		return 0, err
	}
	type itemRate struct {
		id   int64
		rate float64
	}
	var items []itemRate
	for rows.Next() {
		var it itemRate
		if err := rows.Scan(&it.id, &it.rate); err != nil {
			rows.Close()
			return 0, err
		}
		items = append(items, it)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return 0, err
	}
	rows.Close()
	var n int
	for _, it := range items {
		_, err := tx.Exec(ctx, `
			insert into public.inv_price_list_items (price_list_id, item_id, rate)
			values ($1,$2,$3) on conflict do nothing`, listID, it.id, it.rate)
		if err != nil {
			return n, err
		}
		n++
	}
	return n, nil
}

func runMasterLoadSteps(ctx context.Context, pool interface {
	Begin(context.Context) (pgx.Tx, error)
}, tenantID, batchID int64, tier string) error {
	var categoryMap map[string]int64
	steps := []struct {
		name string
		fn   func(context.Context, pgx.Tx) (int, error)
	}{
		{"tax_types", func(ctx context.Context, tx pgx.Tx) (int, error) {
			if err := setWriteBatch(ctx, tx, batchID); err != nil {
				return 0, err
			}
			return loadTaxTypes(ctx, tx, tenantID)
		}},
		{"currency", func(ctx context.Context, tx pgx.Tx) (int, error) {
			if err := setWriteBatch(ctx, tx, batchID); err != nil {
				return 0, err
			}
			_, err := ensureSampleCurrency(ctx, tx, tenantID)
			if err != nil {
				return 0, err
			}
			return 1, nil
		}},
		{"categories", func(ctx context.Context, tx pgx.Tx) (int, error) {
			if err := setWriteBatch(ctx, tx, batchID); err != nil {
				return 0, err
			}
			cats, n, err := loadCategories(ctx, tx, tenantID, tier)
			if err != nil {
				return n, err
			}
			categoryMap = cats
			return n, nil
		}},
		{"locations", func(ctx context.Context, tx pgx.Tx) (int, error) {
			if err := setWriteBatch(ctx, tx, batchID); err != nil {
				return 0, err
			}
			_, n, err := loadLocations(ctx, tx, tenantID)
			return n, err
		}},
		{"suppliers", func(ctx context.Context, tx pgx.Tx) (int, error) {
			if err := setWriteBatch(ctx, tx, batchID); err != nil {
				return 0, err
			}
			lim := 0
			if tier == "lite" {
				lim = 5
			}
			return loadPartnersCSV(ctx, tx, tenantID, "suppliers.csv", "vendor", lim)
		}},
		{"customers", func(ctx context.Context, tx pgx.Tx) (int, error) {
			if err := setWriteBatch(ctx, tx, batchID); err != nil {
				return 0, err
			}
			lim := 0
			if tier == "lite" {
				lim = 10
			}
			n, err := loadPartnersCSV(ctx, tx, tenantID, "customers.csv", "customer", lim)
			if err != nil {
				return n, err
			}
			if tier == "lite" {
				if err := loadExtraLiteCustomer(ctx, tx, tenantID); err != nil {
					return n, err
				}
				n++
			}
			return n, nil
		}},
		{"items", func(ctx context.Context, tx pgx.Tx) (int, error) {
			if err := setWriteBatch(ctx, tx, batchID); err != nil {
				return 0, err
			}
			return loadItems(ctx, tx, tenantID, categoryMap, tier)
		}},
		{"employees", func(ctx context.Context, tx pgx.Tx) (int, error) {
			if err := setWriteBatch(ctx, tx, batchID); err != nil {
				return 0, err
			}
			return loadEmployees(ctx, tx, tenantID, tier)
		}},
	}
	if tier == "standard" {
		steps = append(steps, struct {
			name string
			fn   func(context.Context, pgx.Tx) (int, error)
		}{"price_list", func(ctx context.Context, tx pgx.Tx) (int, error) {
			if err := setWriteBatch(ctx, tx, batchID); err != nil {
				return 0, err
			}
			return loadPriceList(ctx, tx, tenantID, batchID)
		}})
	}
	for _, step := range steps {
		tx, err := pool.Begin(ctx)
		if err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `select pg_advisory_xact_lock(hashtext($1))`, fmt.Sprintf("sampledata:%d", tenantID)); err != nil {
			_ = tx.Rollback(ctx)
			return err
		}
		count, err := step.fn(ctx, tx)
		if err != nil {
			_ = tx.Rollback(ctx)
			return fmt.Errorf("%s: %w", step.name, err)
		}
		_, _ = tx.Exec(ctx, `
			update public.sample_batches
			set progress = coalesce(progress, '{}'::jsonb) || jsonb_build_object('step', $2::text, 'rows', $3::bigint)
			where id = $1`, batchID, step.name, count)
		if err := tx.Commit(ctx); err != nil {
			return fmt.Errorf("%s commit: %w", step.name, err)
		}
	}
	return nil
}