package draftengine

func registerPhaseASales() {
	RegisterType(TypeSpec{
		Key:             "quotation",
		Label:           "Quotation",
		ModuleCode:      "quotation",
		WritePermission: "quotation.quotations_new",
		Risk:            RiskLow,
		ApproveMode:     ApprovePrefillForm,
		SeedKind:        "quotation",
		UIPath:          "/app/quotation/quotations/new",
		Header: []FieldSpec{
			{Name: "partner_id", Kind: FieldCustomer, Required: true, Ask: "Which customer?"},
			{Name: "location_id", Kind: FieldLocation, Required: true, Ask: "Which branch?"},
			{Name: "order_date", Kind: FieldDate, Required: true, Ask: "What date?"},
			{Name: "currency_id", Kind: FieldCurrency, Required: true, Ask: "Which currency?"},
			{Name: "tax_type_id", Kind: FieldTaxType, Required: true, Ask: "Which tax type?"},
		},
		Lines: &LineSpec{ItemRequired: true, QtyRequired: true, MinLines: 1},
	})
	RegisterType(TypeSpec{
		Key:             "sales_order",
		Label:           "Sales order",
		ModuleCode:      "sales_order",
		WritePermission: "sales_order.sales_orders_new",
		Risk:            RiskMedium,
		ApproveMode:     ApprovePrefillForm,
		SeedKind:        "sales_order",
		UIPath:          "/app/sales-order/sales-orders/new",
		Header: []FieldSpec{
			{Name: "partner_id", Kind: FieldCustomer, Required: true, Ask: "Which customer?"},
			{Name: "location_id", Kind: FieldLocation, Required: true, Ask: "Which branch?"},
			{Name: "order_date", Kind: FieldDate, Required: true, Ask: "What order date?"},
			{Name: "delivery_date", Kind: FieldDate, Required: true, Ask: "What delivery date?"},
			{Name: "due_date", Kind: FieldDate, Required: true, Ask: "What due date?"},
			{Name: "currency_id", Kind: FieldCurrency, Required: true, Ask: "Which currency?"},
			{Name: "tax_type_id", Kind: FieldTaxType, Required: true, Ask: "Which tax type?"},
		},
		Lines: &LineSpec{ItemRequired: true, QtyRequired: true, MinLines: 1},
	})
	RegisterType(TypeSpec{
		Key:             "sales_invoice",
		Label:           "Sales invoice",
		ModuleCode:      "sales",
		WritePermission: "sales.sales_new",
		Risk:            RiskHigh,
		ApproveMode:     ApprovePrefillForm,
		SeedKind:        "sales",
		UIPath:          "/app/sales/sales/new",
		Header: []FieldSpec{
			{Name: "partner_id", Kind: FieldCustomer, Required: true, Ask: "Which customer?"},
			{Name: "location_id", Kind: FieldLocation, Required: true, Ask: "Which branch?"},
			{Name: "order_date", Kind: FieldDate, Required: true, Ask: "What order date?"},
			{Name: "due_date", Kind: FieldDate, Required: true, Ask: "What due date?"},
			{Name: "tax_type_id", Kind: FieldTaxType, Required: true, Ask: "Which tax type?"},
		},
		Lines: &LineSpec{ItemRequired: true, QtyRequired: true, MinLines: 1},
	})
}
