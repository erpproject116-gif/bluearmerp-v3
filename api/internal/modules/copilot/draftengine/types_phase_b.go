package draftengine

func registerPhaseBTypes() {
	RegisterType(TypeSpec{
		Key: "delivery_receipt", Label: "Delivery receipt", ModuleCode: "sales_order",
		WritePermission: "sales_order.delivery_receipts_new", Risk: RiskMedium, ApproveMode: ApprovePrefillForm,
		SeedKind: "delivery_receipt", UIPath: "/app/sales-order/delivery-receipts/new",
		Header: []FieldSpec{
			{Name: "sales_order_id", Kind: FieldDocRef, Required: true, Ask: "Which sales order?"},
			{Name: "delivery_date", Kind: FieldDate, Required: true, Ask: "What delivery date?"},
		},
		Lines: &LineSpec{ItemRequired: true, QtyRequired: true, MinLines: 1},
	})
	RegisterType(TypeSpec{
		Key: "collection", Label: "Official receipt", ModuleCode: "finance",
		WritePermission: "finance.official_receipts_new", Risk: RiskHigh, ApproveMode: ApprovePrefillForm,
		SeedKind: "official_receipt", UIPath: "/app/finance/official-receipts/new",
		Header: []FieldSpec{
			{Name: "partner_id", Kind: FieldCustomer, Required: true, Ask: "Which customer?"},
			{Name: "receipt_date", Kind: FieldDate, Required: true, Ask: "What receipt date?"},
		},
		Lines: &LineSpec{MinLines: 0},
	})
	RegisterType(TypeSpec{
		Key: "rfq", Label: "RFQ", ModuleCode: "purchase_order",
		WritePermission: "purchase_order.rfq_create", Risk: RiskLow, ApproveMode: ApprovePrefillForm,
		SeedKind: "rfq", UIPath: "/app/purchase-order/rfq",
		Header: []FieldSpec{},
		Lines:  &LineSpec{ItemRequired: true, QtyRequired: true, MinLines: 1},
	})
	RegisterType(TypeSpec{
		Key: "goods_receipt", Label: "Goods receipt", ModuleCode: "purchase_order",
		WritePermission: "purchase_order.goods_receipts", Risk: RiskMedium, ApproveMode: ApprovePrefillForm,
		SeedKind: "goods_receipt", UIPath: "/app/purchase-order/goods-receipt",
		Header: []FieldSpec{
			{Name: "purchase_order_id", Kind: FieldDocRef, Required: true, Ask: "Which purchase order?"},
			{Name: "location_id", Kind: FieldLocation, Required: true, Ask: "Which branch?"},
			{Name: "receipt_date", Kind: FieldDate, Required: true, Ask: "What receipt date?"},
		},
		Lines: &LineSpec{ItemRequired: true, QtyRequired: true, MinLines: 1},
	})
	RegisterType(TypeSpec{
		Key: "supplier_bill", Label: "Supplier bill", ModuleCode: "purchases",
		WritePermission: "purchases.purchases_new", Risk: RiskHigh, ApproveMode: ApprovePrefillForm,
		SeedKind: "purchases", UIPath: "/app/finance/supplier-invoices/new",
		Header: []FieldSpec{
			{Name: "partner_id", Kind: FieldSupplier, Required: true, Ask: "Which supplier?"},
			{Name: "location_id", Kind: FieldLocation, Required: true, Ask: "Which branch?"},
			{Name: "invoice_date", Kind: FieldDate, Required: true, Ask: "What invoice date?"},
		},
		Lines: &LineSpec{ItemRequired: true, QtyRequired: true, MinLines: 1},
	})
	RegisterType(TypeSpec{
		Key: "supplier_payment", Label: "Supplier payment", ModuleCode: "finance",
		WritePermission: "finance.payment_vouchers_new", Risk: RiskHigh, ApproveMode: ApprovePrefillForm,
		SeedKind: "payment_voucher", UIPath: "/app/finance/payment-vouchers/new",
		Header: []FieldSpec{
			{Name: "partner_id", Kind: FieldSupplier, Required: true, Ask: "Which supplier?"},
			{Name: "payment_date", Kind: FieldDate, Required: true, Ask: "What payment date?"},
		},
		Lines: &LineSpec{MinLines: 0},
	})
	RegisterType(TypeSpec{
		Key: "stock_transfer", Label: "Stock transfer", ModuleCode: "inventory",
		WritePermission: "inventory.stock_entries", Risk: RiskMedium, ApproveMode: ApprovePrefillForm,
		SeedKind: "stock_entry", UIPath: "/app/inventory/stock-entries",
		Header: []FieldSpec{
			{Name: "from_location_id", Kind: FieldLocation, Required: true, Ask: "From which branch?"},
			{Name: "to_location_id", Kind: FieldLocation, Required: true, Ask: "To which branch?"},
			{Name: "entry_date", Kind: FieldDate, Required: true, Ask: "What date?"},
		},
		Lines: &LineSpec{ItemRequired: true, QtyRequired: true, MinLines: 1},
	})
	RegisterType(TypeSpec{
		Key: "stock_adjustment", Label: "Stock adjustment", ModuleCode: "inventory",
		WritePermission: "inventory.stock_movements", Risk: RiskHigh, ApproveMode: ApprovePrefillForm,
		SeedKind: "stock_adjustment", UIPath: "/app/inventory/stock-adjustments",
		Header: []FieldSpec{
			{Name: "reason", Kind: FieldText, Required: true, Ask: "What is the reason?"},
		},
		Lines: &LineSpec{ItemRequired: true, QtyRequired: true, MinLines: 1},
	})
}
