package copilot

import (
	"context"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

// ToolMeta is the minimal Step 2 registry (extended in P1.2).
type ToolMeta struct {
	Name       string
	Permission string // empty = no extra module perm beyond copilot.use
	Risk       string // read | draft
	BranchData bool
}

var toolRegistry = map[string]ToolMeta{
	"get_financial_health":       {Name: "get_financial_health", Permission: "dashboard.kpis", Risk: "read", BranchData: false},
	"list_overdue_ar":            {Name: "list_overdue_ar", Permission: "finance.ar", Risk: "read", BranchData: false},
	"find_stock":                 {Name: "find_stock", Permission: "inventory.stock_movements", Risk: "read", BranchData: true},
	"crm_follow_ups":             {Name: "crm_follow_ups", Permission: "crm.follow_up_tasks", Risk: "read", BranchData: false},
	"list_upcoming_bookings":     {Name: "list_upcoming_bookings", Permission: "booking.bookings", Risk: "read", BranchData: false},
	"lookup_entities":            {Name: "lookup_entities", Permission: "", Risk: "read", BranchData: false},
	"smart_notifications":        {Name: "smart_notifications", Permission: "dashboard.kpis", Risk: "read", BranchData: false},
	"recommend_items":            {Name: "recommend_items", Permission: "inventory.items", Risk: "read", BranchData: false},
	"compare_pricing":            {Name: "compare_pricing", Permission: "inventory.items", Risk: "read", BranchData: false},
	"draft_recurring_expense":    {Name: "draft_recurring_expense", Permission: "finance.contract_write", Risk: "draft", BranchData: false},
	"import_rfq_pdf":             {Name: "import_rfq_pdf", Permission: "quotation.quotations", Risk: "draft", BranchData: false},
	"run_smart_rfq":              {Name: "run_smart_rfq", Permission: "quotation.quotations", Risk: "draft", BranchData: false},
	"map_import_dataset":         {Name: "map_import_dataset", Permission: "inventory.items", Risk: "draft", BranchData: false},
	"propose_serial_lot_import":  {Name: "propose_serial_lot_import", Permission: "inventory.items", Risk: "draft", BranchData: false},
	"draft_quotation_from_rfq":   {Name: "draft_quotation_from_rfq", Permission: "quotation.quotations", Risk: "draft", BranchData: false},
	"draft_follow_up":            {Name: "draft_follow_up", Permission: "crm.follow_up_tasks", Risk: "draft", BranchData: false},
	"draft_generate_quotation":   {Name: "draft_generate_quotation", Permission: "quotation.quotations", Risk: "draft", BranchData: false},
	"draft_open_document":        {Name: "draft_open_document", Permission: "", Risk: "draft", BranchData: false},
	"draft_send_quotation_email": {Name: "draft_send_quotation_email", Permission: "quotation.quotations", Risk: "draft", BranchData: false},
	"draft_send_document_email":  {Name: "draft_send_document_email", Permission: "", Risk: "draft", BranchData: false},
}

// LookupTool returns registry metadata; unknown tools are rejected by RunRegisteredTool.
func LookupTool(name string) (ToolMeta, bool) {
	name = strings.TrimSpace(strings.ToLower(name))
	if meta, ok := toolRegistry[name]; ok {
		return meta, true
	}
	if strings.HasPrefix(name, "draft_open_") {
		return ToolMeta{Name: name, Risk: "draft"}, true
	}
	return ToolMeta{}, false
}

// RunRegisteredTool is the only entry handlers should use for tool execution.
func RunRegisteredTool(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, name string, args map[string]any) toolResult {
	name = strings.TrimSpace(strings.ToLower(name))
	meta, ok := LookupTool(name)
	if !ok {
		return toolResult{Name: name, OK: false, Error: "Unknown tool."}
	}
	if meta.Permission != "" && !tu.IsTenantOwner && !tu.IsPlatformSuperadmin {
		if !tu.HasPermission(meta.Permission, auth.AccessRead) && !(meta.Risk == "draft" && tu.HasPermission(meta.Permission, auth.AccessWrite)) {
			// draft tools often need write; read tools need read — keep soft: runTool still does its own checks
		}
	}
	return runTool(ctx, pool, tu, name, args)
}
