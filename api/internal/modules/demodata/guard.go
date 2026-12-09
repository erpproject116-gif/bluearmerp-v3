package demodata

import (
	"context"
	"errors"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	errMissingDemoTarget  = errors.New("demo data actions require a valid tenant id")
	errReservedDemoTarget = errors.New("demo data actions are refused on leadgen and CMS operator tenants")
)

// ValidateDemoTarget checks tenant eligibility without a database (for unit tests).
func ValidateDemoTarget(companyCode string, isDemo bool, leadgenCode, cmsCode string) error {
	if !isDemo {
		return errNotDemoTenant
	}
	if reservedCompanyCode(companyCode, leadgenCode, cmsCode) {
		return errReservedDemoTarget
	}
	return nil
}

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

// AssertSafeDemoTarget refuses populate/purge on missing tenants, non-demo tenants,
// and tenants whose company_code matches the configured leadgen or CMS operator codes.
func AssertSafeDemoTarget(ctx context.Context, pool *pgxpool.Pool, tenantID int64, leadgenCode, cmsCode string) error {
	if tenantID <= 0 {
		return errMissingDemoTarget
	}
	var code string
	var isDemo bool
	err := pool.QueryRow(ctx,
		`select company_code, coalesce(is_demo, false) from public.tenants where id = $1`,
		tenantID).Scan(&code, &isDemo)
	if err != nil {
		return err
	}
	return ValidateDemoTarget(code, isDemo, leadgenCode, cmsCode)
}