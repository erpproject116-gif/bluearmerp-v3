package draftengine

func registerPhaseAPurchasing() {
	RegisterType(TypeSpec{
		Key:             "purchase_request",
		Label:           "Purchase request",
		ModuleCode:      "purchase_request",
		WritePermission: "purchase_request.purchase_requests_new",
		Risk:            RiskLow,
		ApproveMode:     ApprovePrefillForm,
		SeedKind:        "purchase_request",
		UIPath:          "/app/purchase-request/purchase-requests/new",
		Header: []FieldSpec{
			{Name: "location_id", Kind: FieldLocation, Required: true, Ask: "Which branch?"},
			{Name: "request_date", Kind: FieldDate, Required: true, Ask: "What request date?"},
			{Name: "currency_id", Kind: FieldCurrency, Required: true, Ask: "Which currency?"},
			{Name: "tax_type_id", Kind: FieldTaxType, Required: true, Ask: "Which tax type?"},
		},
		Lines: &LineSpec{ItemRequired: true, QtyRequired: true, MinLines: 1},
	})
	RegisterType(TypeSpec{
		Key:             "purchase_order",
		Label:           "Purchase order",
		ModuleCode:      "purchase_order",
		WritePermission: "purchase_order.purchase_orders_new",
		Risk:            RiskMedium,
		ApproveMode:     ApprovePrefillForm,
		SeedKind:        "purchase_order",
		UIPath:          "/app/purchase-order/purchase-orders",
		Header: []FieldSpec{
			{Name: "partner_id", Kind: FieldSupplier, Required: true, Ask: "Which supplier?"},
			{Name: "location_id", Kind: FieldLocation, Required: true, Ask: "Which branch?"},
			{Name: "order_date", Kind: FieldDate, Required: true, Ask: "What order date?"},
			{Name: "currency_id", Kind: FieldCurrency, Required: true, Ask: "Which currency?"},
			{Name: "tax_type_id", Kind: FieldTaxType, Required: true, Ask: "Which tax type?"},
		},
		Lines: &LineSpec{ItemRequired: true, QtyRequired: true, MinLines: 1},
	})
}
