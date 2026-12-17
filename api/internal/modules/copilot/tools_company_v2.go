package copilot

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/dashboard"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth/datascope"
)

func toolCashPosition(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, _ map[string]any) toolResult {
	const name = "cash_position"
	if !tu.HasPermission("dashboard.kpis", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing dashboard.kpis permission."}
	}
	snap := dashboard.LoadFinancialHealth(ctx, pool, tu.TenantID)
	raw, _ := json.Marshal(map[string]any{
		"cash":         snap.Cash,
		"cash_in_mtd":  snap.Cash.InflowMTD,
		"cash_out_mtd": snap.Cash.OutflowMTD,
		"as_of":        snap.AsOf,
	})
	return toolResult{Name: name, OK: true, Data: raw, DeepLinks: []deepLink{{Label: "Dashboard", Href: "/app/dashboard"}}}
}

func toolCashFlowSummary(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, args map[string]any) toolResult {
	const name = "cash_flow_summary"
	if !tu.HasPermission("dashboard.kpis", auth.AccessRead) && !tu.HasPermission("finance.reports", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing finance/dashboard permission."}
	}
	days := int(argInt64(args, "days"))
	if days <= 0 {
		days = 30
	}
	if days > 366 {
		days = 366
	}
	snap := dashboard.LoadFinancialHealth(ctx, pool, tu.TenantID)
	raw, _ := json.Marshal(map[string]any{
		"days":         days,
		"cash_pulse":   snap.Cash,
		"inflow_mtd":   snap.Cash.InflowMTD,
		"outflow_mtd":  snap.Cash.OutflowMTD,
		"receivables":  snap.Receivables,
		"payables":     snap.Payables,
		"as_of":        snap.AsOf,
		"note":         "Pulse from Financial Health; detailed cash-flow statement lives under Finance reports.",
	})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{
			{Label: "Dashboard", Href: "/app/dashboard"},
			{Label: "Cash flow", Href: "/app/finance/reports/cash-flow"},
		},
	}
}

func toolPurchasesSummary(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, args map[string]any) toolResult {
	const name = "purchases_summary"
	if !tu.HasPermission("purchase_order.purchase_orders", auth.AccessRead) && !tu.HasPermission("dashboard.kpis", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing purchase permission."}
	}
	days := int(argInt64(args, "days"))
	if days <= 0 {
		days = 30
	}
	dsArgs := []any{}
	frag, _, err := datascope.ApplyUserScopesSQL(ctx, pool, tu, datascope.ListFilter{
		CustomerColumn: "po.partner_id",
		LocationColumn: "po.location_id",
	}, 3, &dsArgs)
	if err != nil {
		return toolResult{Name: name, OK: false, Error: "Purchase scope failed."}
	}
	qArgs := []any{tu.TenantID, days}
	qArgs = append(qArgs, dsArgs...)
	var total float64
	var count int64
	_ = pool.QueryRow(ctx, `
		select coalesce(sum(po.grand_total),0)::float8, count(*)::bigint
		from public.po_purchase_orders po
		where po.tenant_id = $1 and po.deleted_at is null
		  and po.order_date >= ((now() at time zone 'Asia/Manila')::date - ($2::int))
		  and coalesce(po.progress_status,'') not in ('void','cancelled','draft')`+frag, qArgs...).Scan(&total, &count)
	raw, _ := json.Marshal(map[string]any{"days": days, "purchase_total": total, "po_count": count})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{{Label: "Purchase orders", Href: "/app/purchase-order/purchase-orders"}},
	}
}

func toolTransactionsLookup(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, args map[string]any) toolResult {
	const name = "transactions_lookup"
	kind := strings.ToLower(argString(args, "kind"))
	if kind == "" {
		kind = "sale"
	}
	limit := argLimit(args, 15, 40)
	q := argString(args, "q")
	switch kind {
	case "sale", "sales", "invoice":
		if !tu.HasPermission("sales.sales", auth.AccessRead) && !tu.HasPermission("dashboard.kpis", auth.AccessRead) {
			return toolResult{Name: name, Denied: true, Error: "Missing sales permission."}
		}
		dsArgs := []any{}
		frag, _, err := datascope.ApplyUserScopesSQL(ctx, pool, tu, datascope.ListFilter{
			CustomerColumn: "s.partner_id", LocationColumn: "s.location_id",
		}, 3, &dsArgs)
		if err != nil {
			return toolResult{Name: name, OK: false, Error: "Scope failed."}
		}
		qArgs := []any{tu.TenantID, q}
		qArgs = append(qArgs, dsArgs...)
		qArgs = append(qArgs, limit)
		rows, err := pool.Query(ctx, fmt.Sprintf(`
			select s.id, coalesce(s.sales_no,''), coalesce(s.progress_status,''), coalesce(s.grand_total,0)::float8,
			  coalesce(p.company_name,''), coalesce(to_char(s.order_date,'YYYY-MM-DD'),'')
			from public.sa_sales s
			left join public.inv_partners p on p.id = s.partner_id
			where s.tenant_id = $1 and s.deleted_at is null
			  and ($2 = '' or s.sales_no ilike '%%'||$2||'%%' or coalesce(p.company_name,'') ilike '%%'||$2||'%%')`+frag+`
			order by s.order_date desc nulls last limit $%d`, len(qArgs)), qArgs...)
		if err != nil {
			return toolResult{Name: name, OK: false, Error: "Sales lookup failed."}
		}
		defer rows.Close()
		out := []map[string]any{}
		for rows.Next() {
			var id int64
			var num, status, partner, date string
			var total float64
			if rows.Scan(&id, &num, &status, &total, &partner, &date) == nil {
				out = append(out, map[string]any{"id": id, "number": num, "status": status, "total": total, "partner": partner, "date": date})
			}
		}
		raw, _ := json.Marshal(map[string]any{"kind": "sale", "rows": out})
		return toolResult{Name: name, OK: true, Data: raw, DeepLinks: []deepLink{{Label: "Sales", Href: "/app/sales/sales"}}}
	default:
		return toolResult{Name: name, OK: false, Error: "Unsupported kind. Use sale for now."}
	}
}

func toolInventorySummary(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, args map[string]any) toolResult {
	const name = "inventory_summary"
	if !tu.HasPermission("inventory.stock_movements", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing inventory permission."}
	}
	dsArgs := []any{}
	frag, _, err := datascope.ApplyUserScopesSQL(ctx, pool, tu, datascope.ListFilter{LocationColumn: "l.id"}, 2, &dsArgs)
	if err != nil {
		return toolResult{Name: name, OK: false, Error: "Location scope failed."}
	}
	qArgs := []any{tu.TenantID}
	qArgs = append(qArgs, dsArgs...)
	var locations int64
	var onHand float64
	_ = pool.QueryRow(ctx, `
		select count(distinct l.id)::bigint, coalesce(sum(b.qty_on_hand),0)::float8
		from public.inv_item_location_balances b
		join public.inv_locations l on l.id = b.location_id and l.tenant_id = b.tenant_id
		where b.tenant_id = $1`+frag, qArgs...).Scan(&locations, &onHand)
	raw, _ := json.Marshal(map[string]any{
		"location_count": locations, "qty_on_hand_sum": onHand,
		"as_of": time.Now().In(time.FixedZone("Asia/Manila", 8*3600)).Format("2006-01-02"),
	})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{{Label: "Find stock", Href: "/app/inventory/find-stock"}},
	}
}

func toolBookkeepingHealth(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, _ map[string]any) toolResult {
	const name = "bookkeeping_health"
	if !tu.HasPermission("dashboard.kpis", auth.AccessRead) && !tu.HasPermission("finance.journal_entries", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing finance permission."}
	}
	snap := dashboard.LoadFinancialHealth(ctx, pool, tu.TenantID)
	raw, _ := json.Marshal(map[string]any{
		"cash":        snap.Cash,
		"receivables": snap.Receivables,
		"payables":    snap.Payables,
		"as_of":       snap.AsOf,
		"note":        "High-level books pulse from Financial Health. Full books-health exceptions live under Finance.",
	})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{{Label: "Dashboard", Href: "/app/dashboard"}, {Label: "Books health", Href: "/app/finance/books-health"}},
	}
}

func toolBIReportSummary(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, _ map[string]any) toolResult {
	const name = "bi_report_summary"
	if !tu.HasPermission("dashboard.kpis", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing dashboard.kpis permission."}
	}
	snap := dashboard.LoadFinancialHealth(ctx, pool, tu.TenantID)
	raw, _ := json.Marshal(map[string]any{
		"financial_health": snap,
		"note":             "Uses the same Financial Health snapshot as the dashboard. Open Financial Insights for the plain-words reading.",
	})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{
			{Label: "Financial Insights", Href: "/app/finance/financial-insights"},
			{Label: "Dashboard", Href: "/app/dashboard"},
		},
	}
}

func toolAlertsForMe(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, _ map[string]any) toolResult {
	const name = "alerts_for_me"
	if !tu.HasPermission("dashboard.kpis", auth.AccessRead) {
		return toolResult{Name: name, Denied: true, Error: "Missing dashboard.kpis permission."}
	}
	snap := dashboard.LoadFinancialHealth(ctx, pool, tu.TenantID)
	raw, _ := json.Marshal(map[string]any{
		"overdue_alert_count": snap.OverdueAlertCount,
		"overdue_alerts":      snap.OverdueAlerts,
		"pipeline":            snap.Pipeline,
	})
	return toolResult{
		Name: name, OK: true, Data: raw,
		DeepLinks: []deepLink{{Label: "Dashboard", Href: "/app/dashboard"}, {Label: "AR aging", Href: "/app/finance/reports/ar-aging"}},
	}
}
