import csv, json
S="Seeded"; P="Partial"; N="Not seeded"
rows=[
# module, screen route (prefix /app), tables, status, today's issue
("Home","/dashboard (KPIs, red flags)","sa_sales, so_sales_orders, quo_quotations, fin_official_receipts, inv_item_location_balances, po_purchase_orders, fin_journal_entries, fin_budget_lines, approval_requests, crm_follow_up_tasks",P,"Sales/stock widgets have rows but nearly all dated today/-1/-3/-14 days, so trends are flat; GL-, budget- and approval-based widgets have no rows"),
("Home","/dashboard/approvals","approval_requests, pr_approvals",P,"pr_approvals seeded by golden scenarios; approval_requests not seeded"),
("Home","/dashboard/period-summary","sa_sales, fin_journal_entries",P,"Single-period data; no month-over-month"),
("Sales","/sales/sales (invoices)","sa_sales, sa_sales_lines, inv_partners, inv_items, quo_tax_types",P,"Rows exist; dated today; tax types include non-PH rates (5%, 6%, 30%)"),
("Sales","/sales/sales-returns","sr_sales_returns, sr_sales_return_lines",N,"Empty"),
("Sales","/sales/credit-notes","fin_credit_notes, fin_credit_note_lines",N,"Empty"),
("Sales","/sales/collective-invoicing/list","sa_collective_invoices, sa_collective_invoice_sales",S,""),
("Sales","/sales/recurring-invoices","fin_recurring_invoices",N,"Empty"),
("Sales","/sales/reports/ar-by-customer","sa_sales, fin_receipt_applications",P,"No aging spread (no 30/60/90-day buckets) because invoices are recent"),
("Sales","/sales/commission-rules, /selling/commissions","sa_commission_rules, sa_commission_accruals",N,"Empty"),
("Quotation","/quotation/quotations","quo_quotations, quo_quotation_lines",S,"Dated today..-14 days"),
("Sales order","/sales-order/sales-orders, /release, /delivery-receipts","so_sales_orders, so_sales_order_release_lines, dr_delivery_receipts",S,""),
("Sales order","/sales-order/shipping/trips, /shipping/orders","dl_delivery_trips, sh_shipping_orders",N,"Empty"),
("POS","/pos (terminal), /pos/manage","pos_settings, pos_sessions, pos_tenders, pos_cash_movements, sa_sales",N,"No shifts, no tenders; GCash/Maya mix invisible; no voids"),
("Stock","/inventory/items, /item-categories, /price-lists","inv_items, inv_item_categories, inv_price_lists",P,"Items seeded (15 named + 135 filler rows 'Wholesale Account N'-style fillers on partners/locations); categories and price lists empty"),
("Stock","/inventory/locations (branches)","inv_locations",P,"88 locations incl. 80 'Warehouse Bay N' filler; branches not Cebu/Mandaue/Lapu-Lapu"),
("Stock","/inventory/reports/on-hand, stock-balance, stock-ledger","inv_item_location_balances, inv_stock_movements",P,"Balances set directly ('qty_on_hand = 50') and not always backed by movements; ledger history short"),
("Stock","Transfers between branches (stock entries)","inv_stock_entries (entry_type transfer/issue/receipt), inv_stock_entry_lines",N,"No transfers, none in transit"),
("Stock","Stock adjustment requests","inv_stock_adjustment_requests",N,"Empty"),
("Stock","/inventory/serial-lot/*","inv_serial_units, inv_lot_batches, inv_serial_events",S,"Golden scenarios anchored to 2025-06-15 (stale)"),
("Purchasing","/purchase-request/purchase-requests","pr_purchase_requests, pr_approvals",S,""),
("Purchasing","/purchase-order/rfq","rfq_requests, rfq_supplier_quotations",N,"Empty"),
("Purchasing","/purchase-order/purchase-orders (all statuses)","po_purchase_orders, po_purchase_order_lines",P,"Some open/received POs; not every status (draft, for approval, approved, in transit, received, closed, cancelled)"),
("Purchasing","/purchase-order/goods-receipt","gr_goods_receipts, gr_goods_receipt_lines",S,""),
("Purchasing","/purchase-order/purchase-returns","prt_purchase_returns",N,"Empty"),
("Payables","/purchases/purchases (supplier invoices), /buying/reports/payable-status","fin_supplier_invoices, fin_payment_vouchers, fin_payment_applications",P,"Some bills/payments; no aging; no withholding (2307) lines"),
("Payables","/purchases/expenses, /recurring-expenses","fin_expenses, fin_recurring_expenses",N,"Empty: no rent, utilities, fuel"),
("Payables","/buying/vendor-credits","fin_vendor_credits",N,"Empty"),
("Collections","/finance/official-receipts, /finance/collections","fin_official_receipts, fin_receipt_applications",P,"Some receipts; no partial payments or overdue story"),
("Banking","/finance/banking, /bank-reconciliation","fin_bank_accounts, fin_bank_statement_lines",P,"Seeded, but bank accounts were said to be out of scope in provision.go comment; check matching"),
("Accounting","/finance/journal-entries, acct-i/reports/general-ledger","fin_journal_entries, fin_journal_entry_lines",N,"SQL seeds never call the Go posting code (invoicejournal.SyncTx, inventorygl.Post*), so seeded documents have no journal entries (only fin_receipt_journal_lines)"),
("Accounting","/finance/acct-i/reports/trial-balance, profit-and-loss, balance-sheet, cash-flow-statement","fin_journal_entry_lines, fin_accounts",N,"Likely empty or not tied to subledgers (unverified behind login)"),
("Accounting","/finance/fiscal-years","fin_fiscal_years, fin_fiscal_periods",N,"Empty unless created at provision (unverified)"),
("Accounting","/finance/budgets","fin_budget_headers, fin_budget_lines",N,"Empty"),
("Accounting","/fixed-assets","fin_fixed_assets, fin_depreciation_runs",N,"Empty"),
("Tax","Withholding codes, 2307 certificates, VAT workpaper","fin_withholding_tax_codes, fin_withholding_tax_lines, fin_bir_2307_certificates, fin_bir_vat_workpaper",N,"Empty (show as data only; make no compliance claims)"),
("HR & payroll","/hr/employees","hr_employees",N,"Only via a separate manual HR sample batch (hr_sample_batches), not part of the demo chain"),
("HR & payroll","/hr/attendance, /hr/leave","hr_time_punches, hr_dtr_entries, hr_leave_requests, hr_leave_balances, hr_holidays",N,"Empty in demo"),
("HR & payroll","/hr/payroll-runs, /hr/remittances, /hr/special-runs (13th month)","hr_pay_periods, hr_payslips, hr_payslip_lines, hr_remittance_batches",N,"Empty in demo; payroll JE via postPayrollAccrualJE in hr/payroll.go never runs"),
("CRM","/crm/leads, /crm/opportunities","crm_leads, crm_opportunities",N,"Empty"),
("CRM","/crm/follow-up-tasks, /crm/warranty-assets, alert rules","crm_follow_up_tasks, crm_warranty_assets, crm_alert_rules",S,""),
("Manufacturing","/production/*, /manufacturing/boms, /work-orders","mfg_boms, mfg_bom_lines, mfg_work_orders",N,"Empty even for the 'Furniture Manufacturing' template"),
("Services / booking / quality","/services/*, /booking/*, /quality/*","svc_jobs, book_bookings, qms_ncrs",N,"Empty (all modules are switched on for demos)"),
("Operations","/operations/*","wm_workspaces, wm_work_items, job_cost_projects",S,""),
("Comms","/comms/chat, /comms/inbox","chat_channels, chat_messages, com_mail_messages",S,"Check that no outbound email can be sent from demo tenants"),
("Users & roles","/user-management/users, /roles","users, tenant_roles, user_data_scopes",P,"Only the owner (store_admin) and two system roles; no branch staff, no branch scopes"),
("Multi-branch","Branch filters on reports, per-branch stock","inv_locations, user_data_scopes",P,"Branches not modelled as 3 stores; filler locations dilute filters"),
]
with open("coverage-matrix.csv","w",newline="",encoding="utf-8") as f:
    wr=csv.writer(f); wr.writerow(["module","screen (route under /app)","data needed (tables)","seeded_today","what a visitor sees today","verification"])
    for r in rows: wr.writerow(list(r)+["code-read only; screen not seen (behind login)"])
vol=[("Branches + warehouse","inv_locations",5,"3 stores + 1 warehouse + 1 in-transit"),("Product categories","inv_item_categories",12,""),("Products","inv_items",79,"master/products.csv; 'large' tier may add variants to ~200"),("Suppliers","inv_partners (vendor)",13,"1 inactive"),("Customers","inv_partners (customer)",52,"50 credit + walk-in + zero-rated ecozone exporter"),("Employees","hr_employees",26,"1 resigned"),("Users (personas)","users + tenant_roles",5,"owner, bookkeeper, 1 branch manager, cashier, stock clerk (login-less personas for demo)"),
("Quotations","quo_quotations",180,"12 months; 30% converted"),("Sales orders","so_sales_orders",150,""),("B2B sales invoices","sa_sales",1400,"12 months, December x1.45"),("POS tickets (detailed)","sa_sales + pos_tenders",4500,"last 60 days, ~25/branch/day"),("POS daily summaries","sa_sales",900,"older months: one summary invoice per branch per day"),("POS shifts","pos_sessions",540,"last 60 days x 3 branches x 3 shifts... reduce to 2/day if slow"),
("Official receipts","fin_official_receipts",1250,"incl. partial payments"),("Purchase requests","pr_purchase_requests",120,"3 waiting approval"),("Purchase orders","po_purchase_orders",220,"every status represented"),("Goods receipts","gr_goods_receipts",200,""),("Supplier invoices","fin_supplier_invoices",200,""),("Payment vouchers","fin_payment_vouchers",170,""),("Expenses","fin_expenses",140,"rent, utilities, fuel, supplies"),
("Stock transfers","inv_stock_entries",160,"2 in transit today"),("Sales returns / credit notes","sr_sales_returns / fin_credit_notes",35,""),("Purchase returns","prt_purchase_returns",10,""),("Voided POS tickets","sa_sales (void)",25,""),("Payroll periods","hr_pay_periods",24,"semi-monthly, 12 months + 13th month special run"),("Payslips","hr_payslips",600,""),("Journal entries","fin_journal_entries",8500,"produced by posting code, never inserted directly"),("Approvals waiting","approval_requests",4,"PO, stock adjustment, expense, credit limit"),("CRM leads / opportunities","crm_leads / crm_opportunities",40,"")]
with open("volumes.csv","w",newline="",encoding="utf-8") as f:
    wr=csv.writer(f); wr.writerow(["entity","table(s)","standard_target","notes"]); [wr.writerow(v) for v in vol]
print(len(rows),"matrix rows",len(vol),"volume rows")
