package sampledata

// SharedParentTables lists parents a sample row may reference when the parent row is untagged (real shared masters).
// Keep in sync with gen_sample_guard_migration.py SHARED_PARENTS.
var SharedParentTables = []string{
	"tenants",
	"users",
	"fin_accounts",
	"quo_tax_types",
	"tenant_settings",
	"tenant_modules",
	"inv_units",
	"tenant_standard_field_settings",
	"tenant_branding",
}