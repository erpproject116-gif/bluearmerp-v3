package copilot

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth/datascope"
)

// recheckDraftPayloadScope verifies tenant ownership of referenced ids before execute.
func recheckDraftPayloadScope(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, draft actionDraft) (msg, code string) {
	p := draft.Payload
	if p == nil || len(p) == 0 {
		return "", ""
	}
	if pool == nil {
		return "Could not verify draft records.", "ERR_INTERNAL"
	}
	checks := []struct {
		key   string
		table string
		col   string
	}{
		{"partner_id", "public.inv_partners", "id"},
		{"quotation_id", "public.quo_quotations", "id"},
		{"sales_id", "public.sa_sales", "id"},
		{"item_id", "public.inv_items", "id"},
	}
	for _, c := range checks {
		id, ok := toPositiveInt64(p[c.key])
		if !ok || c.table == "" {
			continue
		}
		if err := assertTenantRow(ctx, pool, tu.TenantID, c.table, c.col, id); err != nil {
			return "That draft points to a record you cannot use.", "ERR_DENIED_SCOPE"
		}
	}
	// Line item ids
	if raw, ok := p["lines"].([]any); ok {
		for _, line := range raw {
			m, ok := line.(map[string]any)
			if !ok {
				continue
			}
			if id, ok := toPositiveInt64(m["item_id"]); ok {
				if err := assertTenantRow(ctx, pool, tu.TenantID, "public.inv_items", "id", id); err != nil {
					return "That draft points to an item you cannot use.", "ERR_DENIED_SCOPE"
				}
			}
		}
	}
	// Branch-limited users: active branch must match payload branch_id when present.
	if id, ok := toPositiveInt64(p["branch_id"]); ok {
		applies, err := datascope.RoleAppliesUserScopes(ctx, pool, tu)
		if err == nil && applies && tu.ActiveBranchID > 0 && id != tu.ActiveBranchID {
			return "That draft is for another branch.", "ERR_DENIED_SCOPE"
		}
	}
	return "", ""
}

func assertTenantRow(ctx context.Context, pool *pgxpool.Pool, tenantID int64, table, col string, id int64) error {
	var found int64
	q := fmt.Sprintf(`select %s from %s where tenant_id = $1 and %s = $2 limit 1`, col, table, col)
	return pool.QueryRow(ctx, q, tenantID, id).Scan(&found)
}
