# Permission inventory — create/update/delete routes without a server-side write-permission check

Source: `fix/baiko-gap-fixes-step1` @ `4975b0d2` on 17 Dec 2026 (Asia/Manila). **Based on code search:** a script listed all 504 POST/PUT/PATCH/DELETE routes in the business modules (`permission_scan.txt`) and looked for `RequirePermission`/`RequireSubmit` on the route or its group, and `HasPermission(…, write)` in the handler (string or constant). Handlers that check through a helper could be missed, so Cursor confirms every row in P0.

**Result:** 77 route groups found without a write check, in three waves. Already checked (no change needed): journal entries, expenses, recurring expenses/invoices, credit notes, vendor credits, official receipts, payment vouchers, receivables/payables apply, landed costs, delivery receipt create, goods receipt create/serials/lots/reverse, stock entries create/edit/delete, manufacturing BOMs/work orders create/edit, booking, HR employees/leave/DTR/payroll, POS.

**Not gaps (excluded):** scheduled job endpoints (`/finance/jobs/*`, `/crm/jobs/evaluate-alerts`) check a job secret header (`finance/recurring_expenses_job.go:27-43`, `crm/job_evaluator.go:32-38`); employee self-service (`/hr/ess/*`, public job applications `/hr/apply/{code}`) is meant for the employee themself; `/items/search` and `resolve-scan` are reads done with POST; notification read marks are per user; stock-adjustment approve/reject check `canDecideStockAdjustment` (`inventory/stock_adjustment_approval.go:768-771`); PR/sales/supplier-invoice approve/reject check their approve permission through a constant.

**Also check (found unchecked, scope for John):** `finance/journal_entries.go:89-90` journal post/reverse use `RequireSubmit("finance.journal_entries_post")` — checked, listed for completeness.

## Wave 1 — the Phase A documents (quotation, sales order, sales invoice, purchase order, purchase request)
| # | Route registration | Method + path | Handler | Proposed permission | Branch | Note |
|---|---|---|---|---|---|---|
| 11 | `quotation/quotations.go:168` | `POST /api/v1/quotation/quotations` | `quotation/quotations.go:456` | quotation.quotations_new (fallback quotation.quotations) ? | location_id in body; no branch check found | Create |
| 12 | `quotation/quotations.go:175` | `PATCH /api/v1/quotation/quotations/{id}` | `quotation/quotations.go:563` | quotation.quotations (write) ? | location_id; no branch check found | Edit |
| 13 | `quotation/quotations.go:173` | `PATCH /api/v1/quotation/quotations/{id}/progress-status` | `quotation/quotation_print.go:284` | quotation.quotations (write) ? | — | Status |
| 14 | `quotation/quotations.go:176` | `DELETE /api/v1/quotation/quotations/{id}` | `quotation/quotations.go:668` | quotation.quotations (write) ? | — | Delete |
| 15 | `salesorder/sales_orders.go:191` | `POST /api/v1/sales-order/sales-orders` | `salesorder/sales_orders.go:511` | sales_order.sales_orders_new (write) | location_id; no branch check found | Create |
| 16 | `salesorder/sales_orders.go:200` | `PATCH /api/v1/sales-order/sales-orders/{id}` | `salesorder/sales_orders.go:680` | sales_order.sales_orders (write) ? | location_id; no branch check found | Edit |
| 17 | `salesorder/sales_orders.go:196` | `PATCH /api/v1/sales-order/sales-orders/{id}/progress-status` | `salesorder/sales_order_print.go:83` | sales_order.sales_orders (write) ? | — | Status |
| 18 | `salesorder/sales_orders.go:184` | `POST /api/v1/sales-order/sales-orders/releases` | `salesorder/releases.go:153` | sales_order.release ? | location | Releases |
| 19 | `salesorder/sales_orders.go:201` | `DELETE /api/v1/sales-order/sales-orders/{id}` | `salesorder/sales_orders.go:864` | sales_order.sales_orders (write) ? | — | Delete |
| 110 | `sales/sales.go:198` | `POST /api/v1/sales` | `sales/sales.go:531` | sales.sales_new (write) | branchiso.AssertCommercialLocationAccess (already checked) | Create; posts to books |
| 111 | `sales/sales.go:209` | `PATCH /api/v1/sales/{id}` | `sales/sales.go:760` | sales.sales (write) ? | branchiso.AssertCommercialLocationAccess (already checked) | Edit |
| 112 | `sales/sales.go:203` | `PATCH /api/v1/sales/{id}/progress-status` | `sales/sales_print.go:138` | sales.sales (write) ? | loc | Status |
| 113 | `sales/sales.go:204` | `PATCH /api/v1/sales/{id}/invoicing-status` | `sales/sales_print.go:253` | sales.sales (write) ? | — | Status |
| 114 | `sales/sales.go:206` | `PUT /api/v1/sales/{id}/invoice` | `sales/invoice.go:103` | sales.sales (write) ? | — | Invoice details |
| 115 | `sales/sales.go:196` | `PATCH /api/v1/sales/price-batch/lines` | `sales/sales_price_batch.go:206` | sales.sales_price_batch (write) ? | — | Batch price change |
| 116 | `sales/sales_holds.go:43` | `PUT /api/v1/sales/holds/{slot}` | `sales/sales_holds.go:80` | sales.sales_new ? | loc | Parked sale |
| 117 | `sales/sales_holds.go:44` | `DELETE /api/v1/sales/holds/{slot}` | `sales/sales_holds.go:147` | sales.sales_new ? | — | Parked sale |
| 118 | `sales/collective_invoices.go:68` | `POST /api/v1/sales/collective-invoices` | `sales/collective_invoices.go:335` | sales.collective_invoicing (write) ? | — | Create |
| 119 | `sales/collective_invoices.go:69` | `POST /api/v1/sales/collective-invoices/auto-batch` | — | sales.collective_invoicing (write) ? | — | Auto batch |
| 120 | `sales/collective_invoice_links.go:22,23` | `POST /api/v1/sales/collective-invoices/{id}/link-sales, /unlink-sales` | `sales/collective_invoice_links.go:26,30` | sales.collective_invoicing (write) ? | — | Links |
| 121 | `sales/collective_invoices.go:76,77` | `PATCH /api/v1/sales/collective-invoices/{id}/receivable-no, /status` | — | sales.collective_invoice_status (write) ? | — | Status |
| 122 | `sales/sales_return_docs.go:45` | `POST /api/v1/sales/sales-returns/{id}/submit` | `sales/sales_return_docs.go:187` | sales.sales_returns (write) ? | loc | Submit (create itself is checked: sales.sales_returns_new) |
| 123 | `purchaseorder/purchase_orders.go:198` | `POST /api/v1/purchase-order/purchase-orders` | `purchaseorder/purchase_orders.go:592` | purchase_order.purchase_orders_new (fallback purchase_order.purchase_orders) ? | location_id; no branch check found | Create |
| 124 | `purchaseorder/purchase_orders.go:199` | `POST /api/v1/purchase-order/purchase-orders/from-purchase-request/{prId}` | `purchaseorder/purchase_orders.go:700` | purchase_order.purchase_orders_new ? | — | Create from PR (from-supplier-quotation is checked) |
| 125 | `purchaseorder/purchase_orders.go:207` | `PATCH /api/v1/purchase-order/purchase-orders/{id}` | `purchaseorder/purchase_orders.go:1054` | purchase_order.purchase_orders (write) ? | location_id; no branch check found | Edit |
| 126 | `purchaseorder/purchase_orders.go:205,206` | `PATCH /api/v1/purchase-order/purchase-orders/{id}/confirm, /unconfirm` | `purchaseorder/purchase_orders.go:1193,1293` | purchase_order.purchase_orders_confirm (write) ? | — | Confirm |
| 127 | `purchaseorder/purchase_orders.go:208` | `DELETE /api/v1/purchase-order/purchase-orders/{id}` | `purchaseorder/purchase_orders.go:1372` | purchase_order.purchase_orders (write) ? | — | Delete |
| 128 | `purchaseorder/purchase_returns.go:43` | `POST /api/v1/purchase-order/purchase-returns/{id}/submit` | `purchaseorder/purchase_returns.go:199` | purchase_order.purchase_returns_submit (write) | — | Submit (create is checked) |
| 129 | `purchaserequest/purchase_requests.go:191` | `POST /api/v1/purchase-request/purchase-requests` | `purchaserequest/purchase_requests.go:555` | purchase_request.purchase_requests_new (write) | location_id; no branch check found | Create |
| 130 | `purchaserequest/purchase_requests.go:192` | `POST /api/v1/purchase-request/purchase-requests/from-sales-order/{soId}` | `purchaserequest/purchase_requests.go:984` | purchase_request.create_from_sales_order ? | — | Create from SO |
| 131 | `purchaserequest/purchase_requests.go:199` | `PATCH /api/v1/purchase-request/purchase-requests/{id}` | `purchaserequest/purchase_requests.go:647` | purchase_request.purchase_requests (write) ? | location_id; no branch check found | Edit |
| 132 | `purchaserequest/purchase_requests.go:195,196` | `PATCH /api/v1/purchase-request/purchase-requests/{id}/progress-status, /send-status` | `purchaserequest/purchase_request_print.go:78,128` | purchase_request.purchase_requests_status (write) ? | — | Status |
| 133 | `purchaserequest/purchase_requests.go:200` | `DELETE /api/v1/purchase-request/purchase-requests/{id}` | `purchaserequest/purchase_requests.go:794` | purchase_request.purchase_requests (write) ? | — | Delete |
| 134 | `finance/supplier_invoices.go:527` | `POST /api/v1/finance/supplier-invoices` | `finance/supplier_invoices.go:1211` | purchases.purchases_new (write) | location_id; no branch check found | Create; posts to books |
| 135 | `finance/supplier_invoices.go:529,536` | `PUT /api/v1/finance/supplier-invoices/{id}/invoice, PATCH …/{id}` | `finance/purchase_invoice.go:108, finance/supplier_invoices.go:1563` | purchases.purchases (write) ? | loc | Edit |
| 136 | `finance/supplier_invoices.go:537` | `PATCH /api/v1/finance/supplier-invoices/{id}/progress-status` | `finance/supplier_invoices.go:1788` | purchases.purchases_status (write) ? | — | Status |
| 137 | `finance/supplier_invoices.go:538` | `DELETE /api/v1/finance/supplier-invoices/{id}` | `finance/supplier_invoices.go:1336` | purchases.purchases (write) ? | — | Delete |

## Wave 2 — inventory, master data, delivery/receiving actions
| # | Route registration | Method + path | Handler | Proposed permission | Branch | Note |
|---|---|---|---|---|---|---|
| 21 | `inventory/partners.go:95` | `POST /api/v1/inventory/partners` | `inventory/partners.go:209` | inventory.partners (write) | — (master data) | Customers/suppliers create |
| 22 | `inventory/partners.go:98` | `PATCH /api/v1/inventory/partners/{id}` | `inventory/partners.go:262` | inventory.partners (write) | — | Edit |
| 23 | `inventory/partners.go:96,97,99,100` | `bulk-delete, bulk-restore, restore, DELETE …/partners/{id}` | `inventory/master_lifecycle.go:89,93,69; inventory/partners.go:314` | inventory.partners (write) | — | Delete/restore |
| 24 | `inventory/items.go:93` | `POST /api/v1/inventory/items` | `inventory/items.go:183` | inventory.items (write) | — (master data) | Create |
| 25 | `inventory/items.go:98` | `PATCH /api/v1/inventory/items/{id}` | `inventory/items.go:305` | inventory.items (write) | — | Edit |
| 26 | `inventory/items.go:94,95,99,100` | `bulk-delete, bulk-restore, restore, DELETE …/items/{id}` | `inventory/master_lifecycle.go; inventory/items.go:445` | inventory.items (write) | — | Delete/restore |
| 27 | `inventory/items.go:96` | `POST /api/v1/inventory/items/actions/bulk-tracking` | `inventory/bulk_tracking.go:32` | inventory.items_bulk_edit (write) ? | — | Bulk edit |
| 28 | `inventory/item_images.go:26` | `POST /api/v1/inventory/items/{id}/image` | `inventory/item_images.go:37` | inventory.items (write) | — | Image |
| 29 | `inventory/stock_movements.go:43` | `POST /api/v1/inventory/stock-adjustments` | `inventory/stock_adjustment_approval.go:259` | inventory.stock_movements (write) ? | loc; no branch check found | Adjustment |
| 210 | `inventory/stock_adjustment_approval.go:68` | `POST /api/v1/inventory/stock-adjustments/draft` | `inventory/stock_adjustment_approval.go:336` | inventory.stock_movements (write) ? | loc | Only checks approver when editing someone else's draft (:382) |
| 211 | `inventory/stock_entries.go:141` | `POST /api/v1/inventory/stock-entries/{id}/post` | `inventory/stock_entries.go:726` | inventory.stock_entries_post (submit) ? | loc | Route uses RequireSubmit for journal posts; create/edit are checked |
| 212 | `deliveryreceipt/routes.go:16` | `POST /api/v1/sales-order/delivery-receipts/{id}/post` | `deliveryreceipt/delivery_receipts.go:398` | sales_order.delivery_receipts (write) ? | loc | Post (create is checked: sales_order.delivery_receipts_new) |
| 213 | `goodsreceipt/routes.go:23` | `POST /api/v1/goods-receipt/goods-receipts/{id}/post` | `goodsreceipt/goods_receipts.go:1119` | purchase_order.goods_receipts_post (write/submit) ? | loc | Post (create is checked) |
| 214 | `inventory/serial.go:85,86,90` | `POST serial-units/transfer, /register, /adjustments` | `inventory/serial.go:687, serial_register.go:27, serial_adjustment.go:290` | inventory.serial_movements / serial_receive / serial_adjustment ? | loc | Serials |
| 215 | `inventory/serial.go:93,94,95` | `PATCH serial-units/{id}/warranty, PATCH serial-units/{id}, POST …/archive` | — | inventory.serial_registry (write) ? | loc | Serials |
| 216 | `inventory/serial.go:100,101` | `POST lot-batches/adjustments, /register` | `inventory/lot_adjustment.go:193,348` | inventory.serial_adjustment / serial_receive ? | loc | Lots |
| 217 | `inventory/containers.go:128,129,130` | `POST /containers, PATCH, POST …/open` | `inventory/containers.go:262,307,341` | inventory.containers / container_update ? | loc | Containers |
| 218 | `inventory/pack_sessions.go:100,101,102` | `POST /pack-sessions, scans/batch, complete` | `inventory/pack_sessions.go:201,246,308` | inventory.pack_station (write) ? | loc | Pack station |
| 219 | `inventory/product_bundles.go:65,66,67` | `POST/PATCH/DELETE product-bundles` | `inventory/product_bundles.go:200,248,298` | inventory.items (write) ? | — | Bundles |

## Wave 3 — setup data, accounting setup, CRM
| # | Route registration | Method + path | Handler | Proposed permission | Branch | Note |
|---|---|---|---|---|---|---|
| 31 | `inventory/locations.go:45,46,47,48,49,50` | `locations create/bulk-delete/bulk-restore/edit/restore/delete` | `inventory/locations.go:101,138,175` | inventory.locations (write) | — | Setup |
| 32 | `inventory/departments.go:37,38,39` | `departments create/edit/delete` | — | inventory.departments (write) | — | Setup |
| 33 | `inventory/projects.go:37,38,39` | `projects create/edit/delete` | — | inventory.projects (write) | — | Setup |
| 34 | `quotation/currencies.go:42,43,44` | `currencies create/edit/delete` | — | quotation.currencies (write) | — | Setup |
| 35 | `quotation/tax_types.go:50,52,53` | `tax-types create/edit/delete` | — | quotation.tax_types (write) ? (or quotation.tax_mngt) | — | Setup |
| 36 | `finance/accounts.go:55,57,58,60,63,64,65` | `accounts create/ensure-*/defaults/edit/delete/restore` | `finance/accounts.go:160,219,280,340` | finance.acct_i or finance.acct_ii (write) ? | — | Chart of accounts |
| 37 | `finance/bank_accounts.go:71,72` | `bank-accounts create/edit` | `finance/bank_accounts.go:190,265` | finance.bank_reconciliation (write) ? | — | Setup |
| 38 | `finance/bank_register.go:44` | `POST /api/v1/finance/bank-transfers` | `finance/bank_register.go:314` | finance.bank_reconciliation (write) ? | — | Moves money |
| 39 | `finance/bank_reconciliation.go:81` | `POST /api/v1/finance/bank-reconciliation/match` | `finance/bank_reconciliation.go:567` | finance.bank_reconciliation (write) | — | Reconciliation |
| 310 | `finance/fiscal_years.go:42,43,44` | `fiscal-years create/close/reopen` | `finance/fiscal_years.go:82,144,179` | finance.fiscal_years (write) | — | Closing |
| 311 | `finance/fiscal_periods.go:37,38` | `fiscal-periods close/reopen` | `finance/fiscal_periods.go:123,160` | finance.fiscal_years (write) ? | — | Closing |
| 312 | `finance/coa_replace.go:24,25` | `coa-replace-requests/{id}/approve, /reject` | `finance/coa_replace.go:185,189` | owner only (request itself is owner-only, :42) ? | — | Chart replace |
| 313 | `crm/leads.go:81,83` | `POST /api/v1/crm/leads, PATCH …/{id}` | `crm/leads.go:152,213` | crm.leads (write) ? | — | Leads (route group only requires CRM view, crm/routes.go:20) |
| 314 | `crm/leads.go:84` | `POST /api/v1/crm/leads/{id}/convert-to-quotation` | `crm/leads.go:250` | quotation.quotations_new + crm.leads ? | loc | Creates a quotation |
| 315 | `crm/leads.go:87,89` | `opportunities create/edit` | `crm/leads.go:515,577` | crm.opportunities (write) ? | — |  |
| 316 | `crm/follow_up_tasks.go:86` | `POST /api/v1/crm/follow-up-tasks` | `crm/follow_up_tasks.go:299` | crm.follow_up_tasks or crm.create_follow_up (write) ? | — |  |
| 317 | `crm/follow_up_tasks.go:87,88` | `PATCH follow-up-tasks/{id}, /stage` | `crm/follow_up_tasks.go:359,428` | crm.follow_up_tasks (write) ? | — | Already limits to the person in charge (CanAccessPicRecord) |
| 318 | `crm/warranty_assets.go:55,57` | `PATCH warranty-assets bulk/{id}` | — | crm.warranty_assets (write) ? | — |  |
| 319 | `crm/routes.go:37` | `PATCH /api/v1/crm/alert-rules/{id}` | `crm/alert_rules.go:81` | crm.settings_alert_rules (write) ? | — | Settings |
| 320 | `inventory/repair_registrations.go:84,86,87,88` | `repair registrations create/edit/delete/convert` | — | after_sales.register_repair_new ? | loc |  |
| 321 | `inventory/repair_orders.go:108,110,111,112` | `repair orders status/create/edit/delete` | — | after_sales.repair_orders_new ? | loc |  |

"?" = Cursor confirms the exact code in the permission catalog (migrations seed `permission_features`) and what the web screen uses to show the button. Branch column: for documents with a location, the fix also checks the location against `branchiso.CommercialLocationIDs` **only if** the branch-isolation policy is on for that company (same rule as sales invoices), so nothing changes for companies that don't use branch isolation.
