package draftengine

func registerPhaseCCore() {
	RegisterType(TypeSpec{
		Key: "customer", Label: "Customer", ModuleCode: "inventory",
		WritePermission: "inventory.partners", Risk: RiskMedium, ApproveMode: ApprovePrefillForm,
		SeedKind: "partner_customer", UIPath: "/app/inventory/partners",
		Header: []FieldSpec{{Name: "company_name", Kind: FieldText, Required: true, Ask: "What is the customer name?"}},
	})
	RegisterType(TypeSpec{
		Key: "supplier", Label: "Supplier", ModuleCode: "inventory",
		WritePermission: "inventory.partners", Risk: RiskMedium, ApproveMode: ApprovePrefillForm,
		SeedKind: "partner_supplier", UIPath: "/app/inventory/partners",
		Header: []FieldSpec{{Name: "company_name", Kind: FieldText, Required: true, Ask: "What is the supplier name?"}},
	})
	RegisterType(TypeSpec{
		Key: "item", Label: "Item", ModuleCode: "inventory",
		WritePermission: "inventory.items", Risk: RiskMedium, ApproveMode: ApprovePrefillForm,
		SeedKind: "item", UIPath: "/app/inventory/items",
		Header: []FieldSpec{{Name: "item_name", Kind: FieldText, Required: true, Ask: "What is the item name?"}},
	})
	RegisterType(TypeSpec{
		Key: "lead", Label: "Lead", ModuleCode: "crm",
		WritePermission: "crm.leads", Risk: RiskLow, ApproveMode: ApprovePrefillForm,
		SeedKind: "lead", UIPath: "/app/crm/leads",
		Header: []FieldSpec{{Name: "lead_name", Kind: FieldText, Required: true, Ask: "What is the lead name?"}},
	})
	RegisterType(TypeSpec{
		Key: "journal_entry", Label: "Journal entry", ModuleCode: "finance",
		WritePermission: "finance.journal_entries_new", Risk: RiskHigh, ApproveMode: ApprovePrefillForm,
		SeedKind: "journal_entry", UIPath: "/app/finance/journal-entries",
		Header: []FieldSpec{{Name: "entry_date", Kind: FieldDate, Required: true, Ask: "What entry date?"}},
		Lines:  &LineSpec{MinLines: 2},
	})
	RegisterType(TypeSpec{
		Key: "expense", Label: "Expense", ModuleCode: "finance",
		WritePermission: "finance.expenses_write", Risk: RiskHigh, ApproveMode: ApprovePrefillForm,
		SeedKind: "expense", UIPath: "/app/purchases/expenses",
		Header: []FieldSpec{
			{Name: "amount", Kind: FieldMoney, Required: true, Ask: "How much?"},
			{Name: "expense_date", Kind: FieldDate, Required: true, Ask: "What date?"},
		},
	})
	RegisterType(TypeSpec{
		Key: "sales_return", Label: "Sales return", ModuleCode: "sales",
		WritePermission: "sales.sales_returns_new", Risk: RiskHigh, ApproveMode: ApprovePrefillForm,
		SeedKind: "sales_return", UIPath: "/app/sales/sales-returns",
		Header: []FieldSpec{{Name: "source_invoice", Kind: FieldDocRef, Required: true, Ask: "Which invoice?"}},
		Lines:  &LineSpec{ItemRequired: true, QtyRequired: true, MinLines: 1},
	})
	RegisterType(TypeSpec{
		Key: "credit_note", Label: "Credit note", ModuleCode: "finance",
		WritePermission: "finance.credit_notes_write", Risk: RiskHigh, ApproveMode: ApprovePrefillForm,
		SeedKind: "credit_note", UIPath: "/app/sales/credit-notes",
		Header: []FieldSpec{
			{Name: "partner_id", Kind: FieldCustomer, Required: true, Ask: "Which customer?"},
			{Name: "amount_total", Kind: FieldMoney, Required: true, Ask: "How much?"},
		},
	})
	RegisterType(TypeSpec{
		Key: "work_order", Label: "Work order", ModuleCode: "manufacturing",
		WritePermission: "manufacturing.work_orders", Risk: RiskMedium, ApproveMode: ApprovePrefillForm,
		SeedKind: "work_order", UIPath: "/app/manufacturing/work-orders",
		Header: []FieldSpec{{Name: "qty_to_produce", Kind: FieldQty, Required: true, Ask: "How many to produce?"}},
	})
	RegisterType(TypeSpec{
		Key: "follow_up", Label: "Follow-up", ModuleCode: "crm",
		WritePermission: "crm.follow_up_tasks", Risk: RiskLow, ApproveMode: ApproveCreateRecord,
		SeedKind: "follow_up", UIPath: "/app/crm/follow-up-tasks",
		Header: []FieldSpec{
			{Name: "title", Kind: FieldText, Required: true, Ask: "What is the follow-up title?"},
			{Name: "due_date", Kind: FieldDate, Required: true, Ask: "When is it due?"},
		},
	})
}

// PhaseCEnabled flips after Phase C staging OK per group.
var PhaseCEnabled = false
