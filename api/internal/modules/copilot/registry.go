package copilot

import (
	"context"
	"encoding/json"
	"sort"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

// ToolMeta is the P1.2 registry entry: schema + permission + risk + branch flag.
type ToolMeta struct {
	Name        string
	Description string
	Permission  string // empty = no extra module perm beyond copilot.use
	Risk        string // read | draft
	BranchData  bool
	Parameters  json.RawMessage // JSON Schema object for function.parameters
}

func schemaObject(props string, required ...string) json.RawMessage {
	req := "[]"
	if len(required) > 0 {
		b, _ := json.Marshal(required)
		req = string(b)
	}
	raw := `{"type":"object","properties":` + props + `,"additionalProperties":false,"required":` + req + `}`
	return json.RawMessage(raw)
}

var emptyObjectSchema = json.RawMessage(`{"type":"object","properties":{},"additionalProperties":false}`)

var toolRegistry = map[string]ToolMeta{
	"get_financial_health": {
		Name: "get_financial_health", Description: "Cash, receivables, payables and pipeline snapshot for this company.",
		Permission: "dashboard.kpis", Risk: "read", BranchData: false, Parameters: emptyObjectSchema,
	},
	"list_overdue_ar": {
		Name: "list_overdue_ar", Description: "List overdue customer invoices (accounts receivable).",
		Permission: "finance.ar", Risk: "read", BranchData: false, Parameters: emptyObjectSchema,
	},
	"find_stock": {
		Name: "find_stock", Description: "Find on-hand and available stock for an item code or name at allowed locations.",
		Permission: "inventory.stock_movements", Risk: "read", BranchData: true,
		Parameters: schemaObject(`{"q":{"type":"string","description":"Item code or name to search"}}`, "q"),
	},
	"crm_follow_ups": {
		Name: "crm_follow_ups", Description: "Open CRM follow-up tasks for this company.",
		Permission: "crm.follow_up_tasks", Risk: "read", BranchData: false, Parameters: emptyObjectSchema,
	},
	"list_upcoming_bookings": {
		Name: "list_upcoming_bookings", Description: "Upcoming bookings and appointments.",
		Permission: "booking.bookings", Risk: "read", BranchData: false, Parameters: emptyObjectSchema,
	},
	"lookup_entities": {
		Name: "lookup_entities", Description: "Look up customers, vendors, items, or documents by name, code, or @mention.",
		Permission: "", Risk: "read", BranchData: false,
		Parameters: schemaObject(`{"q":{"type":"string","description":"Search text"},"entities":{"type":"array","items":{"type":"object"}}}`),
	},
	"smart_notifications": {
		Name: "smart_notifications", Description: "Recent alerts and smart notifications for the signed-in user.",
		Permission: "dashboard.kpis", Risk: "read", BranchData: false, Parameters: emptyObjectSchema,
	},
	"recommend_items": {
		Name: "recommend_items", Description: "Suggest catalog items matching a short search phrase.",
		Permission: "inventory.items", Risk: "read", BranchData: false,
		Parameters: schemaObject(`{"q":{"type":"string","description":"Item search text"}}`, "q"),
	},
	"compare_pricing": {
		Name: "compare_pricing", Description: "Compare pricing for an item across recent sales or list prices.",
		Permission: "inventory.items", Risk: "read", BranchData: false,
		Parameters: schemaObject(`{"q":{"type":"string","description":"Item to price-compare"}}`, "q"),
	},
	"customer_summary": {
		Name: "customer_summary", Description: "Customer open AR and recent sales for one partner.",
		Permission: "inventory.partners", Risk: "read", BranchData: true,
		Parameters: schemaObject(`{"partner_id":{"type":"integer"},"q":{"type":"string","description":"Customer name or code"}}`),
	},
	"sales_summary": {
		Name: "sales_summary", Description: "Sales totals and top items for a recent period (days).",
		Permission: "dashboard.kpis", Risk: "read", BranchData: true,
		Parameters: schemaObject(`{"days":{"type":"integer","description":"Look-back days, default 30"}}`),
	},
	"top_debtors": {
		Name: "top_debtors", Description: "Top customers by outstanding receivable balance.",
		Permission: "dashboard.kpis", Risk: "read", BranchData: true,
		Parameters: schemaObject(`{"limit":{"type":"integer"}}`),
	},
	"low_stock": {
		Name: "low_stock", Description: "Items below reorder level at allowed locations.",
		Permission: "inventory.stock_movements", Risk: "read", BranchData: true,
		Parameters: schemaObject(`{"limit":{"type":"integer"}}`),
	},
	"po_status": {
		Name: "po_status", Description: "Open purchase orders with status and totals.",
		Permission: "purchase_order.purchase_orders", Risk: "read", BranchData: true,
		Parameters: schemaObject(`{"limit":{"type":"integer"}}`),
	},
	"pending_approvals": {
		Name: "pending_approvals", Description: "Items waiting for approval in this company.",
		Permission: "dashboard.kpis", Risk: "read", BranchData: false,
		Parameters: schemaObject(`{"limit":{"type":"integer"}}`),
	},
	"item_price_history": {
		Name: "item_price_history", Description: "List price plus recent sale and purchase unit prices for an item.",
		Permission: "inventory.items", Risk: "read", BranchData: false,
		Parameters: schemaObject(`{"item_id":{"type":"integer"},"q":{"type":"string"}}`),
	},
	"document_lookup": {
		Name: "document_lookup", Description: "Look up one sale, quotation, PO, or sales order with lines.",
		Permission: "", Risk: "read", BranchData: true,
		Parameters: schemaObject(`{"doc_type":{"type":"string","description":"sale|quotation|po|so"},"id":{"type":"integer"},"number":{"type":"string"}}`, "doc_type"),
	},
	"cash_position": {
		Name: "cash_position", Description: "Current cash pulse (in/out MTD and YTD).",
		Permission: "dashboard.kpis", Risk: "read", BranchData: false, Parameters: emptyObjectSchema,
	},
	"cash_flow_summary": {
		Name: "cash_flow_summary", Description: "Cash flow pulse for a recent period from Financial Health.",
		Permission: "dashboard.kpis", Risk: "read", BranchData: false,
		Parameters: schemaObject(`{"days":{"type":"integer"}}`),
	},
	"purchases_summary": {
		Name: "purchases_summary", Description: "Purchase order totals for a recent period.",
		Permission: "purchase_order.purchase_orders", Risk: "read", BranchData: true,
		Parameters: schemaObject(`{"days":{"type":"integer"}}`),
	},
	"transactions_lookup": {
		Name: "transactions_lookup", Description: "Recent sales documents matching a search.",
		Permission: "sales.sales", Risk: "read", BranchData: true,
		Parameters: schemaObject(`{"kind":{"type":"string"},"q":{"type":"string"},"limit":{"type":"integer"}}`),
	},
	"inventory_summary": {
		Name: "inventory_summary", Description: "On-hand quantity totals across allowed locations.",
		Permission: "inventory.stock_movements", Risk: "read", BranchData: true, Parameters: emptyObjectSchema,
	},
	"bookkeeping_health": {
		Name: "bookkeeping_health", Description: "High-level books pulse from Financial Health.",
		Permission: "dashboard.kpis", Risk: "read", BranchData: false, Parameters: emptyObjectSchema,
	},
	"bi_report_summary": {
		Name: "bi_report_summary", Description: "Financial Health snapshot for BI-style reading.",
		Permission: "dashboard.kpis", Risk: "read", BranchData: false, Parameters: emptyObjectSchema,
	},
	"alerts_for_me": {
		Name: "alerts_for_me", Description: "Overdue and pipeline alerts the user can see.",
		Permission: "dashboard.kpis", Risk: "read", BranchData: false, Parameters: emptyObjectSchema,
	},
	"ask_user": {
		Name: "ask_user", Description: "Ask the user a clarifying question with up to 5 short choices. Use when the request is ambiguous.",
		Permission: "", Risk: "read", BranchData: false,
		Parameters: schemaObject(`{"question":{"type":"string"},"choices":{"type":"array","items":{"type":"string"},"maxItems":5}}`, "question"),
	},
	"draft_recurring_expense": {
		Name: "draft_recurring_expense", Description: "Create a stored draft for a recurring expense (nothing posted until Approve).",
		Permission: "finance.contract_write", Risk: "draft", BranchData: false,
		Parameters: schemaObject(`{"name":{"type":"string"},"amount":{"type":"number"},"frequency":{"type":"string","enum":["monthly","weekly","yearly"]},"category":{"type":"string"}}`, "name", "amount", "frequency"),
	},
	"import_rfq_pdf": {
		Name: "import_rfq_pdf", Description: "Open Import RFQ with an attached PDF note (UI seed only).",
		Permission: "quotation.quotations", Risk: "draft", BranchData: false,
		Parameters: schemaObject(`{"note":{"type":"string"}}`),
	},
	"run_smart_rfq": {
		Name: "run_smart_rfq", Description: "Run Smart RFQ on an attached RFQ PDF and draft a quotation suggestion.",
		Permission: "quotation.quotations", Risk: "draft", BranchData: false,
		Parameters: schemaObject(`{"attachment_name":{"type":"string"},"page_from":{"type":"integer"},"page_to":{"type":"integer"}}`),
	},
	"map_import_dataset": {
		Name: "map_import_dataset", Description: "Stage a Migration Center mapped import from an attached sheet.",
		Permission: "inventory.items", Risk: "draft", BranchData: false,
		Parameters: schemaObject(`{"dataset":{"type":"string"},"attachment_name":{"type":"string"}}`),
	},
	"propose_serial_lot_import": {
		Name: "propose_serial_lot_import", Description: "Propose a serial/lot receive import (draft only).",
		Permission: "inventory.items", Risk: "draft", BranchData: false,
		Parameters: schemaObject(`{"attachment_name":{"type":"string"},"item_code":{"type":"string"}}`),
	},
	"draft_quotation_from_rfq": {
		Name: "draft_quotation_from_rfq", Description: "Draft a quotation from Smart RFQ extracted lines (stored draft only).",
		Permission: "quotation.quotations", Risk: "draft", BranchData: false,
		Parameters: schemaObject(`{"customer_id":{"type":"integer"},"lines":{"type":"array","items":{"type":"object"}}}`),
	},
	"draft_follow_up": {
		Name: "draft_follow_up", Description: "Draft a CRM follow-up task (stored draft; nothing written until Approve).",
		Permission: "crm.follow_up_tasks", Risk: "draft", BranchData: false,
		Parameters: schemaObject(`{"q":{"type":"string","description":"Partner or task context"},"partner_id":{"type":"integer"},"title":{"type":"string"},"due_date":{"type":"string"}}`),
	},
	"draft_generate_quotation": {
		Name: "draft_generate_quotation", Description: "Open Quotations prefilled for a customer (UI seed draft).",
		Permission: "quotation.quotations", Risk: "draft", BranchData: false,
		Parameters: schemaObject(`{"customer_id":{"type":"integer"},"customer_label":{"type":"string"}}`),
	},
	"draft_open_document": {
		Name: "draft_open_document", Description: "Open a create form for a document kind (quotation, sales_order, purchase_order, etc.).",
		Permission: "", Risk: "draft", BranchData: false,
		Parameters: schemaObject(`{"kind":{"type":"string","description":"Document kind to open"},"partner_id":{"type":"integer"},"partner_label":{"type":"string"}}`, "kind"),
	},
	"draft_send_quotation_email": {
		Name: "draft_send_quotation_email", Description: "Prepare quotation email compose (mail sent only from the document screen).",
		Permission: "quotation.quotations", Risk: "draft", BranchData: false,
		Parameters: schemaObject(`{"quotation_id":{"type":"integer"},"customer_id":{"type":"integer"}}`),
	},
	"draft_send_document_email": {
		Name: "draft_send_document_email", Description: "Prepare document email compose for a sales or purchase document.",
		Permission: "", Risk: "draft", BranchData: false,
		Parameters: schemaObject(`{"doc_type":{"type":"string"},"doc_id":{"type":"integer"}}`),
	},
}

// LookupTool returns registry metadata; unknown tools are rejected by RunRegisteredTool.
func LookupTool(name string) (ToolMeta, bool) {
	name = strings.TrimSpace(strings.ToLower(name))
	if meta, ok := toolRegistry[name]; ok {
		return meta, true
	}
	if strings.HasPrefix(name, "draft_open_") {
		return ToolMeta{
			Name: name, Description: "Open a create form for a document kind.",
			Risk: "draft", Parameters: schemaObject(`{"partner_id":{"type":"integer"},"partner_label":{"type":"string"}}`),
		}, true
	}
	return ToolMeta{}, false
}

// ListRegisteredTools returns a stable snapshot of the named registry (no draft_open_* wildcards).
func ListRegisteredTools() []ToolMeta {
	out := make([]ToolMeta, 0, len(toolRegistry))
	for _, name := range sortedToolNames() {
		out = append(out, toolRegistry[name])
	}
	return out
}

func sortedToolNames() []string {
	names := make([]string, 0, len(toolRegistry))
	for n := range toolRegistry {
		names = append(names, n)
	}
	sort.Strings(names)
	return names
}

// AsLLMTool converts registry metadata to an OpenAI-compatible tools[] entry.
func (m ToolMeta) AsLLMTool() llm.Tool {
	params := m.Parameters
	if len(params) == 0 {
		params = emptyObjectSchema
	}
	return llm.Tool{
		Type: "function",
		Function: llm.ToolFunction{
			Name:        m.Name,
			Description: m.Description,
			Parameters:  params,
		},
	}
}

// ToolsForUser returns LLM tool schemas the user is allowed to call (P1.2 / S4.3).
func ToolsForUser(tu auth.TenantUser) []llm.Tool {
	out := make([]llm.Tool, 0, len(toolRegistry))
	for _, name := range sortedToolNames() {
		meta := toolRegistry[name]
		if !toolPermitted(tu, meta) {
			continue
		}
		out = append(out, meta.AsLLMTool())
	}
	return out
}

// RunRegisteredTool is the only entry handlers should use for tool execution.
func RunRegisteredTool(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, name string, args map[string]any) toolResult {
	name = strings.TrimSpace(strings.ToLower(name))
	meta, ok := LookupTool(name)
	if !ok {
		return toolResult{Name: name, OK: false, Error: "Unknown tool."}
	}
	if !toolPermitted(tu, meta) {
		return toolResult{Name: name, OK: false, Denied: true, Error: "Permission is required for this tool."}
	}
	return runTool(ctx, pool, tu, name, args)
}
