package sampledata

import (
	"context"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

const (
	datasetCode    = "ph_retail"
	datasetVersion = 1
)

func reservedCompanyCode(companyCode, leadgenCode, cmsCode string) bool {
	norm := func(s string) string { return strings.ToUpper(strings.TrimSpace(s)) }
	c := norm(companyCode)
	if c == "" {
		return false
	}
	if lg := norm(leadgenCode); lg != "" && c == lg {
		return true
	}
	if cms := norm(cmsCode); cms != "" && c == cms {
		return true
	}
	return false
}

func assertSafeTenant(ctx context.Context, q pgx.Tx, tenantID int64, leadgenCode, cmsCode string) error {
	var code string
	if err := q.QueryRow(ctx, `select company_code from public.tenants where id = $1`, tenantID).Scan(&code); err != nil {
		return err
	}
	if reservedCompanyCode(code, leadgenCode, cmsCode) {
		return errReservedTenant
	}
	return nil
}

func actorCanManageSampleData(tu auth.TenantUser) bool {
	if !tu.HasPermission("settings.sample_data", auth.AccessWrite) {
		return false
	}
	role := strings.ToLower(strings.TrimSpace(tu.TenantRole))
	switch {
	case tu.IsTenantOwner, tu.IsStoreAdmin:
		return true
	case role == "admin", role == "owner", role == "store_admin":
		return true
	default:
		return false
	}
}

func assertActor(actor auth.TenantUser) error {
	if !actorCanManageSampleData(actor) {
		return errForbidden
	}
	return nil
}

func assertActorRead(actor auth.TenantUser) error {
	if !actor.HasPermission("settings.sample_data", auth.AccessRead) {
		return errForbidden
	}
	role := strings.ToLower(strings.TrimSpace(actor.TenantRole))
	switch {
	case actor.IsTenantOwner, actor.IsStoreAdmin:
		return nil
	case role == "admin", role == "owner", role == "store_admin":
		return nil
	default:
		return errForbidden
	}
}

type rowQuery interface {
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}

func companyCodeForTenant(ctx context.Context, pool *pgxpool.Pool, tenantID int64) (string, error) {
	var code string
	err := pool.QueryRow(ctx, `select company_code from public.tenants where id = $1`, tenantID).Scan(&code)
	return code, err
}