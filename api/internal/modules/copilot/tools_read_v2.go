package copilot

import (
	"context"
	"encoding/json"
	"fmt"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/finance"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/approval"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth/datascope"
)

func argString(args map[string]any, key string) string {
	if args == nil {
		return ""
	}
	if s, ok := args[key].(string); ok {
		return strings.TrimSpace(s)
	}
	return ""
}

func argInt64(args map[string]any, key string) int64 {
	if args == nil {
		return 0
	}
	switch v := args[key].(type) {
	case float64:
		return int64(v)
	case int64:
		return v
	case int:
		return int64(v)
	case json.Number:
		n, _ := v.Int64()
		return n
	case string:
		n, _ := strconv.ParseInt(strings.TrimSpace(v), 10, 64)
		return n
	default:
		return 0
	}
}

func argLimit(args map[string]any, def, max int) int {
	n := int(argInt64(args, "limit"))
	if n <= 0 {
		n = def
	}
	if n > max {
		n = max
	}
	return n
}

func toolCustomerSummary(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, args map[string]any) toolResult {
	const name = "customer_summary"
	if !tu.HasPermission("inventory.partners", auth.AccessRead) && !tu.HasPermission("crm.clients", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing partners/clients permission."}
	}
	partnerID := argInt64(args, "partner_id")
	q := argString(args, "q")
	if partnerID <= 0 && q == "" {
		return toolResult{Name: name, OK: false, Error: "partner_id or q is required."}
	}
	dsArgs := []any{}
	frag, next, err := datascope.ApplyUserScopesSQL(ctx, pool, tu, datascope.ListFilter{
		CustomerColumn: "p.id",
	}, 2, &dsArgs)
	if err != nil {
		return toolResult{Name: name, OK: false, Error: "Customer scope failed."}
	}
	var pid int64
	var code, label string
	if partnerID > 0 {
		argsQ := []any{tu.TenantID, partnerID}
		argsQ = append(argsQ, dsArgs...)
		err = pool.QueryRow(ctx, `
			select p.id, coalesce(p.partner_code,''), coalesce(p.company_name, '')
			from public.inv_partners p
			where p.tenant_id = $1 and p.id = $2 and p.deleted_at is null`+frag, argsQ...).Scan(&pid, &code, &label)
	} else {
		argsQ := []any{tu.TenantID, q}
		argsQ = append(argsQ, dsArgs...)
		err = pool.QueryRow(ctx, `
			select p.id, coalesce(p.partner_code,''), coalesce(p.company_name, '')
			from public.inv_partners p
			where p.tenant_id = $1 and p.deleted_at is null
			  and (p.partner_code ilike '%'||$2||'%' or coalesce(p.company_name,'') ilike '%'||$2||'%')`+frag+`
			order by p.partner_code limit 1`, argsQ...).Scan(&pid, &code, &label)
		_ = next
	}
	if err != nil || pid == 0 {
		return toolResult{Name: name, OK: false, Error: "Customer not found in your scope."}
	}

	var openAR float64
	_ = pool.QueryRow(ctx, `
		select coalesce(sum(greatest(s.grand_total - coalesce(recv.received,0), 0)), 0)::float8
		from public.sa_sales s
		`+finance.SaleAppliedLateralSQLAsOf("s", "")+`
		where s.tenant_id = $1 and s.partner_id = $2 and s.deleted_at is null
		  and coalesce(s.progress_status,'') not in ('void','cancelled','draft')
		  and (s.grand_total - coalesce(recv.received,0)) > 0.009`, tu.TenantID, pid).Scan(&openAR)

	type saleRow struct {
		ID        int64   `json:"id"`
		Number    string  `json:"number"`
		Total     float64 `json:"total"`
		OrderDate string  `json:"order_date"`
	}
	sales := []saleRow{}
	dsSale := []any{}
	saleFrag, _, _ := datascope.ApplyUserScopesSQL(ctx, pool, tu, datascope.ListFilter{
		CustomerColumn: "s.partner_id",
		LocationColumn: "s.location_id",
	}, 3, &dsSale)
	saleArgs := []any{tu.TenantID, pid}
	saleArgs = append(saleArgs, dsSale...)
	rows, err := pool.Query(ctx, `
		select s.id, coalesce(s.sales_no,''), coalesce(s.grand_total,0)::float8,
		  coalesce(to_char(s.order_date, 'YYYY-MM-DD'), '')
		from public.sa_sales s
		where s.tenant_id = $1 and s.partner_id = $2 and s.deleted_at is null`+saleFrag+`
		order by s.order_date desc nulls last, s.id desc
		limit 5`, saleArgs...)
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var r saleRow
			if rows.Scan(&r.ID, &r.Number, &r.Total, &r.OrderDate) == nil {
				sales = append(sales, r)
			}
		}
	}

	raw, _ := json.Marshal(map[string]any{
		"partner_id": pid, "partner_code": code, "partner_name": label,
		"open_ar": openAR, "recent_sales": sales,
	})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{
			{Label: "Customer", Href: fmt.Sprintf("/app/inventory/partners/%d", pid)},
			{Label: "AR aging", Href: "/app/finance/reports/ar-aging"},
		},
	}
}

func toolSalesSummary(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, args map[string]any) toolResult {
	const name = "sales_summary"
	if !tu.HasPermission("dashboard.kpis", auth.AccessRead) && !tu.HasPermission("sales.sales", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing sales/dashboard permission."}
	}
	days := int(argInt64(args, "days"))
	if days <= 0 {
		days = 30
	}
	if days > 366 {
		days = 366
	}
	dsArgs := []any{}
	frag, _, err := datascope.ApplyUserScopesSQL(ctx, pool, tu, datascope.ListFilter{
		CustomerColumn: "s.partner_id",
		LocationColumn: "s.location_id",
	}, 3, &dsArgs)
	if err != nil {
		return toolResult{Name: name, OK: false, Error: "Sales scope failed."}
	}
	qArgs := []any{tu.TenantID, days}
	qArgs = append(qArgs, dsArgs...)
	var total float64
	var count int64
	_ = pool.QueryRow(ctx, `
		select coalesce(sum(s.grand_total),0)::float8, count(*)::bigint
		from public.sa_sales s
		where s.tenant_id = $1 and s.deleted_at is null
		  and s.order_date >= ((now() at time zone 'Asia/Manila')::date - ($2::int))
		  and coalesce(s.progress_status,'') not in ('void','cancelled','draft')`+frag, qArgs...).Scan(&total, &count)

	type topItem struct {
		ItemCode string  `json:"item_code"`
		ItemName string  `json:"item_name"`
		Qty      float64 `json:"qty"`
		Amount   float64 `json:"amount"`
	}
	tops := []topItem{}
	tArgs := []any{tu.TenantID, days}
	tArgs = append(tArgs, dsArgs...)
	trows, err := pool.Query(ctx, `
		select coalesce(i.item_code,''), coalesce(i.item_name,''),
		  coalesce(sum(l.qty),0)::float8, coalesce(sum(l.line_total),0)::float8
		from public.sa_sales_lines l
		join public.sa_sales s on s.id = l.sale_id and s.tenant_id = l.tenant_id
		left join public.inv_items i on i.id = l.item_id and i.tenant_id = l.tenant_id
		where s.tenant_id = $1 and s.deleted_at is null
		  and s.order_date >= ((now() at time zone 'Asia/Manila')::date - ($2::int))
		  and coalesce(s.progress_status,'') not in ('void','cancelled','draft')`+frag+`
		group by i.item_code, i.item_name
		order by 4 desc nulls last
		limit 5`, tArgs...)
	if err == nil {
		defer trows.Close()
		for trows.Next() {
			var r topItem
			if trows.Scan(&r.ItemCode, &r.ItemName, &r.Qty, &r.Amount) == nil {
				tops = append(tops, r)
			}
		}
	}
	raw, _ := json.Marshal(map[string]any{
		"days": days, "sales_total": total, "sale_count": count, "top_items": tops,
		"as_of": time.Now().In(time.FixedZone("Asia/Manila", 8*3600)).Format("2006-01-02"),
	})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{{Label: "Sales", Href: "/app/sales/sales"}, {Label: "Dashboard", Href: "/app/dashboard"}},
	}
}

func toolTopDebtors(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, args map[string]any) toolResult {
	const name = "top_debtors"
	if !tu.HasPermission("dashboard.kpis", auth.AccessRead) && !tu.HasPermission("finance.reports_ar_by_customer", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing AR report permission."}
	}
	limit := argLimit(args, 10, 25)
	dsArgs := []any{}
	frag, _, err := datascope.ApplyUserScopesSQL(ctx, pool, tu, datascope.ListFilter{
		CustomerColumn: "s.partner_id",
		LocationColumn: "s.location_id",
	}, 2, &dsArgs)
	if err != nil {
		return toolResult{Name: name, OK: false, Error: "AR scope failed."}
	}
	qArgs := []any{tu.TenantID}
	qArgs = append(qArgs, dsArgs...)
	qArgs = append(qArgs, limit)
	limitIdx := len(qArgs)
	rows, err := pool.Query(ctx, fmt.Sprintf(`
		select p.id, coalesce(p.partner_code,''), coalesce(p.company_name, ''),
		  coalesce(sum(greatest(s.grand_total - coalesce(recv.received,0), 0)), 0)::float8 as balance
		from public.sa_sales s
		join public.inv_partners p on p.id = s.partner_id and p.tenant_id = s.tenant_id
		`+finance.SaleAppliedLateralSQLAsOf("s", "")+`
		where s.tenant_id = $1 and s.deleted_at is null
		  and coalesce(s.progress_status,'') not in ('void','cancelled','draft')`+frag+`
		group by p.id, p.partner_code, p.company_name
		having coalesce(sum(greatest(s.grand_total - coalesce(recv.received,0), 0)), 0) > 0.009
		order by balance desc
		limit $%d`, limitIdx), qArgs...)
	if err != nil {
		return toolResult{Name: name, OK: false, Error: "Top debtors query failed."}
	}
	defer rows.Close()
	type row struct {
		PartnerID   int64   `json:"partner_id"`
		PartnerCode string  `json:"partner_code"`
		PartnerName string  `json:"partner_name"`
		Balance     float64 `json:"balance"`
	}
	out := []row{}
	for rows.Next() {
		var r row
		if rows.Scan(&r.PartnerID, &r.PartnerCode, &r.PartnerName, &r.Balance) == nil {
			out = append(out, r)
		}
	}
	raw, _ := json.Marshal(map[string]any{"rows": out, "limit": limit})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{{Label: "AR by customer", Href: "/app/finance/reports/ar-by-customer"}},
	}
}

func toolLowStock(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, args map[string]any) toolResult {
	const name = "low_stock"
	if !tu.HasPermission("inventory.stock_movements", auth.AccessRead) && !tu.HasPermission("crm.reports_low_stock", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing stock permission."}
	}
	limit := argLimit(args, 15, 40)
	dsArgs := []any{}
	frag, _, err := datascope.ApplyUserScopesSQL(ctx, pool, tu, datascope.ListFilter{
		LocationColumn: "l.id",
	}, 2, &dsArgs)
	if err != nil {
		return toolResult{Name: name, OK: false, Error: "Location scope failed."}
	}
	// Same reorder logic as crm.lowStockSQL (unexported) — keep SQL aligned with that report.
	qArgs := []any{tu.TenantID}
	qArgs = append(qArgs, dsArgs...)
	qArgs = append(qArgs, limit)
	limitIdx := len(qArgs)
	rows, err := pool.Query(ctx, fmt.Sprintf(`
		select i.item_code, i.item_name, l.location_name,
		  bal.qty_on_hand::float8,
		  coalesce(bal.reorder_level, i.reorder_level)::float8 as reorder_level,
		  (coalesce(bal.reorder_level, i.reorder_level) - bal.qty_on_hand)::float8 as shortfall
		from public.inv_item_location_balances bal
		join public.inv_items i on i.id = bal.item_id and i.tenant_id = bal.tenant_id
		join public.inv_locations l on l.id = bal.location_id
		where bal.tenant_id = $1
		  and coalesce(bal.reorder_level, i.reorder_level) is not null
		  and bal.qty_on_hand < coalesce(bal.reorder_level, i.reorder_level)`+frag+`
		order by shortfall desc
		limit $%d`, limitIdx), qArgs...)
	if err != nil {
		return toolResult{Name: name, OK: false, Error: "Low stock query failed."}
	}
	defer rows.Close()
	type row struct {
		ItemCode     string  `json:"item_code"`
		ItemName     string  `json:"item_name"`
		LocationName string  `json:"location_name"`
		QtyOnHand    float64 `json:"qty_on_hand"`
		ReorderLevel float64 `json:"reorder_level"`
		Shortfall    float64 `json:"shortfall"`
	}
	out := []row{}
	for rows.Next() {
		var r row
		if rows.Scan(&r.ItemCode, &r.ItemName, &r.LocationName, &r.QtyOnHand, &r.ReorderLevel, &r.Shortfall) == nil {
			out = append(out, r)
		}
	}
	raw, _ := json.Marshal(map[string]any{"rows": out})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{{Label: "Low stock", Href: "/app/crm/reports/low-stock"}},
	}
}

func toolPOStatus(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, args map[string]any) toolResult {
	const name = "po_status"
	if !tu.HasPermission("purchase_order.purchase_orders", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing purchase order permission."}
	}
	limit := argLimit(args, 15, 40)
	dsArgs := []any{}
	frag, _, err := datascope.ApplyUserScopesSQL(ctx, pool, tu, datascope.ListFilter{
		CustomerColumn: "po.partner_id",
		LocationColumn: "po.location_id",
	}, 2, &dsArgs)
	if err != nil {
		return toolResult{Name: name, OK: false, Error: "PO scope failed."}
	}
	qArgs := []any{tu.TenantID}
	qArgs = append(qArgs, dsArgs...)
	qArgs = append(qArgs, limit)
	limitIdx := len(qArgs)
	rows, err := pool.Query(ctx, fmt.Sprintf(`
		select po.id, coalesce(po.purchase_order_no,''), coalesce(po.progress_status,''),
		  coalesce(p.company_name, ''),
		  coalesce(to_char(po.order_date, 'YYYY-MM-DD'), ''),
		  coalesce(po.grand_total,0)::float8
		from public.po_purchase_orders po
		left join public.inv_partners p on p.id = po.partner_id and p.tenant_id = po.tenant_id
		where po.tenant_id = $1 and po.deleted_at is null
		  and coalesce(po.progress_status,'') in ('confirmed','partially_received','submitted','approved','open')`+frag+`
		order by po.order_date desc nulls last, po.id desc
		limit $%d`, limitIdx), qArgs...)
	if err != nil {
		return toolResult{Name: name, OK: false, Error: "PO status query failed."}
	}
	defer rows.Close()
	type row struct {
		ID       int64   `json:"id"`
		Number   string  `json:"number"`
		Status   string  `json:"status"`
		Vendor   string  `json:"vendor"`
		OrderDate string `json:"order_date"`
		Total    float64 `json:"total"`
	}
	out := []row{}
	for rows.Next() {
		var r row
		if rows.Scan(&r.ID, &r.Number, &r.Status, &r.Vendor, &r.OrderDate, &r.Total) == nil {
			out = append(out, r)
		}
	}
	raw, _ := json.Marshal(map[string]any{"rows": out})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{{Label: "Purchase orders", Href: "/app/purchase-order/purchase-orders"}},
	}
}

func toolPendingApprovals(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, args map[string]any) toolResult {
	const name = "pending_approvals"
	if !tu.HasPermission("dashboard.view", auth.AccessRead) && !tu.HasPermission("dashboard.kpis", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing dashboard permission."}
	}
	limit := argLimit(args, 20, 50)
	items, err := approval.ListPending(ctx, pool, tu.TenantID, limit)
	if err != nil {
		return toolResult{Name: name, OK: false, Error: "Could not load approvals."}
	}
	if items == nil {
		items = []approval.Request{}
	}
	raw, _ := json.Marshal(map[string]any{"rows": items, "count": len(items)})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{{Label: "Approvals", Href: "/app/dashboard/approvals"}},
	}
}

func toolItemPriceHistory(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, args map[string]any) toolResult {
	const name = "item_price_history"
	if !tu.HasPermission("inventory.items", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing inventory.items permission."}
	}
	q := argString(args, "q")
	itemID := argInt64(args, "item_id")
	if itemID <= 0 && q == "" {
		return toolResult{Name: name, OK: false, Error: "item_id or q is required."}
	}
	var id int64
	var code, label string
	var listPrice float64
	var err error
	if itemID > 0 {
		err = pool.QueryRow(ctx, `
			select id, coalesce(item_code,''), coalesce(item_name,''), coalesce(sales_price,0)::float8
			from public.inv_items where tenant_id = $1 and id = $2 and deleted_at is null`,
			tu.TenantID, itemID).Scan(&id, &code, &label, &listPrice)
	} else {
		err = pool.QueryRow(ctx, `
			select id, coalesce(item_code,''), coalesce(item_name,''), coalesce(sales_price,0)::float8
			from public.inv_items
			where tenant_id = $1 and deleted_at is null
			  and (item_code ilike '%'||$2||'%' or item_name ilike '%'||$2||'%')
			order by item_code limit 1`, tu.TenantID, q).Scan(&id, &code, &label, &listPrice)
	}
	if err != nil || id == 0 {
		return toolResult{Name: name, OK: false, Error: "Item not found."}
	}

	dsArgs := []any{}
	frag, _, _ := datascope.ApplyUserScopesSQL(ctx, pool, tu, datascope.ListFilter{
		CustomerColumn: "s.partner_id",
		LocationColumn: "s.location_id",
	}, 3, &dsArgs)
	type priceRow struct {
		Source string  `json:"source"`
		Date   string  `json:"date"`
		Price  float64 `json:"unit_price"`
	}
	history := []priceRow{}
	sArgs := []any{tu.TenantID, id}
	sArgs = append(sArgs, dsArgs...)
	srows, err := pool.Query(ctx, `
		select coalesce(to_char(s.order_date,'YYYY-MM-DD'),''),
		  coalesce(l.unit_vat_inc,0)::float8
		from public.sa_sales_lines l
		join public.sa_sales s on s.id = l.sale_id and s.tenant_id = l.tenant_id
		where l.tenant_id = $1 and l.item_id = $2 and s.deleted_at is null`+frag+`
		order by s.order_date desc nulls last
		limit 20`, sArgs...)
	if err == nil {
		defer srows.Close()
		for srows.Next() {
			var r priceRow
			r.Source = "sale"
			if srows.Scan(&r.Date, &r.Price) == nil {
				history = append(history, r)
			}
		}
	}
	prows, err := pool.Query(ctx, `
		select coalesce(to_char(po.order_date,'YYYY-MM-DD'),''),
		  coalesce(l.unit_vat_inc,0)::float8
		from public.po_purchase_order_lines l
		join public.po_purchase_orders po on po.id = l.purchase_order_id and po.tenant_id = l.tenant_id
		where l.tenant_id = $1 and l.item_id = $2 and po.deleted_at is null
		order by po.order_date desc nulls last
		limit 10`, tu.TenantID, id)
	if err == nil {
		defer prows.Close()
		for prows.Next() {
			var r priceRow
			r.Source = "purchase"
			if prows.Scan(&r.Date, &r.Price) == nil {
				history = append(history, r)
			}
		}
	}
	raw, _ := json.Marshal(map[string]any{
		"item_id": id, "item_code": code, "item_name": label,
		"list_price": listPrice, "history": history,
	})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{{Label: "Items", Href: "/app/inventory/items"}},
	}
}

func toolDocumentLookup(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, args map[string]any) toolResult {
	const name = "document_lookup"
	docType := strings.ToLower(argString(args, "doc_type"))
	if docType == "" {
		docType = strings.ToLower(argString(args, "kind"))
	}
	id := argInt64(args, "id")
	number := argString(args, "number")
	if docType == "" || (id <= 0 && number == "") {
		return toolResult{Name: name, OK: false, Error: "doc_type and id or number are required."}
	}

	pack := func(perm, href string, header map[string]any, lines []map[string]any) toolResult {
		if !tu.HasPermission(perm, auth.AccessRead) {
			return toolResult{Name: name, Denied: true, Error: "Missing permission for this document."}
		}
		raw, _ := json.Marshal(map[string]any{"doc_type": docType, "header": header, "lines": lines})
		return toolResult{Name: name, OK: true, Data: raw, DeepLinks: []deepLink{{Label: "Open", Href: href}}}
	}

	switch docType {
	case "sale", "sales", "invoice", "sales_invoice":
		var hid int64
		var num, status, partner string
		var total float64
		var locID, partnerID *int64
		var err error
		if id > 0 {
			err = pool.QueryRow(ctx, `
				select s.id, coalesce(s.sales_no,''), coalesce(s.progress_status,''), coalesce(s.grand_total,0)::float8,
				  coalesce(p.company_name, ''), s.location_id, s.partner_id
				from public.sa_sales s
				left join public.inv_partners p on p.id = s.partner_id
				where s.tenant_id = $1 and s.id = $2 and s.deleted_at is null`, tu.TenantID, id).
				Scan(&hid, &num, &status, &total, &partner, &locID, &partnerID)
		} else {
			err = pool.QueryRow(ctx, `
				select s.id, coalesce(s.sales_no,''), coalesce(s.progress_status,''), coalesce(s.grand_total,0)::float8,
				  coalesce(p.company_name, ''), s.location_id, s.partner_id
				from public.sa_sales s
				left join public.inv_partners p on p.id = s.partner_id
				where s.tenant_id = $1 and s.sales_no = $2 and s.deleted_at is null`, tu.TenantID, number).
				Scan(&hid, &num, &status, &total, &partner, &locID, &partnerID)
		}
		if err != nil {
			return toolResult{Name: name, OK: false, Error: "Sale not found."}
		}
		if !docInScope(ctx, pool, tu, partnerID, locID) {
			return toolResult{Name: name, Denied: true, Error: "Document is outside your branch or customer scope."}
		}
		lines := loadDocLinesTyped(ctx, pool, tu.TenantID, `
			select coalesce(i.item_code,''), coalesce(i.item_name,''), coalesce(l.qty,0)::float8, coalesce(l.line_total,0)::float8
			from public.sa_sales_lines l
			left join public.inv_items i on i.id = l.item_id
			where l.tenant_id = $1 and l.sale_id = $2
			order by l.line_no nulls last, l.id limit 40`, hid)
		return pack("sales.sales", fmt.Sprintf("/app/sales/sales/%d", hid), map[string]any{
			"id": hid, "number": num, "status": status, "partner": partner, "total": total,
		}, lines)

	case "quotation", "quote":
		var hid int64
		var num, status, partner string
		var total float64
		var locID, partnerID *int64
		var err error
		if id > 0 {
			err = pool.QueryRow(ctx, `
				select q.id, coalesce(q.reference_no,''), coalesce(q.progress_status,''), coalesce(q.grand_total,0)::float8,
				  coalesce(p.company_name, ''), q.location_id, q.partner_id
				from public.qt_quotations q
				left join public.inv_partners p on p.id = q.partner_id
				where q.tenant_id = $1 and q.id = $2 and q.deleted_at is null`, tu.TenantID, id).
				Scan(&hid, &num, &status, &total, &partner, &locID, &partnerID)
		} else {
			err = pool.QueryRow(ctx, `
				select q.id, coalesce(q.reference_no,''), coalesce(q.progress_status,''), coalesce(q.grand_total,0)::float8,
				  coalesce(p.company_name, ''), q.location_id, q.partner_id
				from public.qt_quotations q
				left join public.inv_partners p on p.id = q.partner_id
				where q.tenant_id = $1 and q.reference_no = $2 and q.deleted_at is null`, tu.TenantID, number).
				Scan(&hid, &num, &status, &total, &partner, &locID, &partnerID)
		}
		if err != nil {
			return toolResult{Name: name, OK: false, Error: "Quotation not found."}
		}
		if !docInScope(ctx, pool, tu, partnerID, locID) {
			return toolResult{Name: name, Denied: true, Error: "Document is outside your branch or customer scope."}
		}
		lines := loadDocLinesTyped(ctx, pool, tu.TenantID, `
			select coalesce(i.item_code,''), coalesce(i.item_name,''), coalesce(l.qty,0)::float8, coalesce(l.line_total,0)::float8
			from public.qt_quotation_lines l
			left join public.inv_items i on i.id = l.item_id
			where l.tenant_id = $1 and l.quotation_id = $2
			order by l.line_no nulls last, l.id limit 40`, hid)
		return pack("quotation.quotations", fmt.Sprintf("/app/quotation/quotations/%d", hid), map[string]any{
			"id": hid, "number": num, "status": status, "partner": partner, "total": total,
		}, lines)

	case "po", "purchase_order", "purchase-order":
		var hid int64
		var num, status, partner string
		var total float64
		var locID, partnerID *int64
		var err error
		if id > 0 {
			err = pool.QueryRow(ctx, `
				select po.id, coalesce(po.purchase_order_no,''), coalesce(po.progress_status,''), coalesce(po.grand_total,0)::float8,
				  coalesce(p.company_name, ''), po.location_id, po.partner_id
				from public.po_purchase_orders po
				left join public.inv_partners p on p.id = po.partner_id
				where po.tenant_id = $1 and po.id = $2 and po.deleted_at is null`, tu.TenantID, id).
				Scan(&hid, &num, &status, &total, &partner, &locID, &partnerID)
		} else {
			err = pool.QueryRow(ctx, `
				select po.id, coalesce(po.purchase_order_no,''), coalesce(po.progress_status,''), coalesce(po.grand_total,0)::float8,
				  coalesce(p.company_name, ''), po.location_id, po.partner_id
				from public.po_purchase_orders po
				left join public.inv_partners p on p.id = po.partner_id
				where po.tenant_id = $1 and po.purchase_order_no = $2 and po.deleted_at is null`, tu.TenantID, number).
				Scan(&hid, &num, &status, &total, &partner, &locID, &partnerID)
		}
		if err != nil {
			return toolResult{Name: name, OK: false, Error: "Purchase order not found."}
		}
		if !docInScope(ctx, pool, tu, partnerID, locID) {
			return toolResult{Name: name, Denied: true, Error: "Document is outside your branch or customer scope."}
		}
		lines := loadDocLinesTyped(ctx, pool, tu.TenantID, `
			select coalesce(i.item_code,''), coalesce(i.item_name,''), coalesce(l.qty,0)::float8, coalesce(l.line_total,0)::float8
			from public.po_purchase_order_lines l
			left join public.inv_items i on i.id = l.item_id
			where l.tenant_id = $1 and l.purchase_order_id = $2
			order by l.line_no nulls last, l.id limit 40`, hid)
		return pack("purchase_order.purchase_orders", fmt.Sprintf("/app/purchase-order/purchase-orders/%d", hid), map[string]any{
			"id": hid, "number": num, "status": status, "partner": partner, "total": total,
		}, lines)

	case "so", "sales_order", "sales-order":
		var hid int64
		var num, status, partner string
		var total float64
		var locID, partnerID *int64
		var err error
		if id > 0 {
			err = pool.QueryRow(ctx, `
				select so.id, coalesce(so.sales_order_no,''), coalesce(so.progress_status,''), coalesce(so.grand_total,0)::float8,
				  coalesce(p.company_name, ''), so.location_id, so.partner_id
				from public.so_sales_orders so
				left join public.inv_partners p on p.id = so.partner_id
				where so.tenant_id = $1 and so.id = $2 and so.deleted_at is null`, tu.TenantID, id).
				Scan(&hid, &num, &status, &total, &partner, &locID, &partnerID)
		} else {
			err = pool.QueryRow(ctx, `
				select so.id, coalesce(so.sales_order_no,''), coalesce(so.progress_status,''), coalesce(so.grand_total,0)::float8,
				  coalesce(p.company_name, ''), so.location_id, so.partner_id
				from public.so_sales_orders so
				left join public.inv_partners p on p.id = so.partner_id
				where so.tenant_id = $1 and so.sales_order_no = $2 and so.deleted_at is null`, tu.TenantID, number).
				Scan(&hid, &num, &status, &total, &partner, &locID, &partnerID)
		}
		if err != nil {
			return toolResult{Name: name, OK: false, Error: "Sales order not found."}
		}
		if !docInScope(ctx, pool, tu, partnerID, locID) {
			return toolResult{Name: name, Denied: true, Error: "Document is outside your branch or customer scope."}
		}
		lines := loadDocLinesTyped(ctx, pool, tu.TenantID, `
			select coalesce(i.item_code,''), coalesce(i.item_name,''), coalesce(l.qty,0)::float8, coalesce(l.line_total,0)::float8
			from public.so_sales_order_lines l
			left join public.inv_items i on i.id = l.item_id
			where l.tenant_id = $1 and l.sales_order_id = $2
			order by l.line_no nulls last, l.id limit 40`, hid)
		return pack("sales_order.sales_orders", fmt.Sprintf("/app/sales-order/sales-orders/%d", hid), map[string]any{
			"id": hid, "number": num, "status": status, "partner": partner, "total": total,
		}, lines)
	default:
		return toolResult{Name: name, OK: false, Error: "Unsupported doc_type. Use sale, quotation, po, or so."}
	}
}

func loadDocLinesTyped(ctx context.Context, pool *pgxpool.Pool, tenantID int64, sql string, docID int64) []map[string]any {
	rows, err := pool.Query(ctx, sql, tenantID, docID)
	if err != nil {
		return []map[string]any{}
	}
	defer rows.Close()
	out := []map[string]any{}
	for rows.Next() {
		var code, name string
		var qty, total float64
		if rows.Scan(&code, &name, &qty, &total) == nil {
			out = append(out, map[string]any{"item_code": code, "item_name": name, "qty": qty, "line_total": total})
		}
	}
	return out
}

func docInScope(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, partnerID, locationID *int64) bool {
	pid, lid := any(nil), any(nil)
	if partnerID != nil {
		pid = *partnerID
	}
	if locationID != nil {
		lid = *locationID
	}
	dsArgs := []any{}
	frag, _, err := datascope.ApplyUserScopesSQL(ctx, pool, tu, datascope.ListFilter{
		CustomerColumn: "d.partner_id",
		LocationColumn: "d.location_id",
	}, 3, &dsArgs)
	if err != nil {
		return false
	}
	if strings.TrimSpace(frag) == "" {
		return true
	}
	fullArgs := []any{pid, lid}
	fullArgs = append(fullArgs, dsArgs...)
	var ok int
	err = pool.QueryRow(ctx, `select 1 from (select $1::bigint as partner_id, $2::bigint as location_id) d where true`+frag, fullArgs...).Scan(&ok)
	return err == nil
}
