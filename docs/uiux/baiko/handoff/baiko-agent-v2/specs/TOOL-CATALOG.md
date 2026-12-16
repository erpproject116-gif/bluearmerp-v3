# Tool catalog

Kind: **read** (returns data), **draft** (creates a stored draft only), **ui** (navigation/prefill only). Risk: low/medium/high. "Branch" = must apply datascope.

## Existing tools (keep, wrap in registry)
| Tool | Kind | Permission today | Branch today | Change |
|---|---|---|---|---|
| get_financial_health | read | dashboard.kpis R | no | branch-aware variant when user is branch-limited |
| list_overdue_ar | read | dashboard.kpis R | no | add customer filter, branch, top N |
| find_stock | read | inventory.stock_movements R | **no** | apply datascope (locations) |
| crm_follow_ups | read | crm.follow_up_tasks R or KPIs | no | add "mine only" arg |
| list_upcoming_bookings | read | booking.bookings R | no | branch if bookings have location |
| lookup_entities | read | **none** | no | per-type permission map |
| smart_notifications | read | crm.notifications R or KPIs | no | keep |
| recommend_items | read | inventory.items R or stock R | n/a | keep |
| compare_pricing | read | inventory.items R | n/a | keep |
| draft_recurring_expense | draft | checked at approve: finance.contract_write W | n/a | structured args (name, amount>0, frequency enum) |
| import_rfq_pdf | ui | none | n/a | keep |
| run_smart_rfq | read/draft | quotation.quotations R | n/a | keep pipeline |
| map_import_dataset | ui | migration.center R (W at approve) | n/a | keep |
| propose_serial_lot_import | ui | inventory.serial_receive R | n/a | keep |
| draft_quotation_from_rfq | draft/ui | quotation W at approve | n/a | keep |
| draft_follow_up | draft | crm.follow_up_tasks W at approve | n/a | structured args, partner verified |
| draft_generate_quotation / draft_open_document | ui | module W when seeded | n/a | structured lines validated against DB |
| draft_send_quotation_email / draft_send_document_email | ui | none at approve | n/a | require module read of the document |

## Proposed read tools (Phase 1), all call existing module code
| Tool | Purpose | Permission (verify codes in permission catalog) | Branch |
|---|---|---|---|
| customer_summary | balance, last orders, overdue invoices for one customer | partners R + sales R | yes |
| sales_summary | sales by period / branch / item / salesperson | sales R or dashboard.kpis R | yes |
| top_debtors | top N receivables with ageing | dashboard.kpis R | yes |
| low_stock | items below reorder point by location | inventory.stock_movements R | yes |
| po_status | open POs, expected dates, partial receipts | purchase_order R | yes |
| pending_approvals | items waiting for this user's approval | approval module R | yes |
| item_price_history | sale/purchase price trend for an item | inventory.items R + sales R | n/a |
| document_lookup | one SO/PO/invoice/quotation with lines | module R of that doc type | yes |

## Proposed read tools for company data (added 16 Dec 2026, from LEARNING-PLAN.md)
All read-only, call the same report/module code the screens use, same permissions, branch-scoped where the data has a branch. Verify permission codes and module functions in preflight.

| Tool | Purpose | Permission (verify) | Branch |
|---|---|---|---|
| cash_flow_summary | cash in, cash out, net cash by period and account | finance reports R | yes |
| cash_position | current cash and bank balances | finance reports R | yes |
| purchases_summary | purchases by period / supplier / item | purchase or supplier invoice R | yes |
| transactions_lookup | recent transactions of one type with filters | module R of that type | yes |
| inventory_summary | stock value, movement, slow movers by location | inventory.stock_movements R | yes |
| bookkeeping_health | books health exceptions, unmatched bank lines, draft journals, ready-to-close | finance.journal_entries R | n/a |
| bi_report_summary | result of an existing BI / Financial Insights report with its plain-words reading | same permission as that report | yes |
| alerts_for_me | alerts and red flags the user is allowed to see, with reasons | per alert type | yes |

## Proposed draft tools (Phase 1-3)
| Tool | Draft type | Approve does | Permission at approve |
|---|---|---|---|
| draft_purchase_request_from_low_stock | open_purchase_request (seeded) | opens PR form prefilled | purchase_request W |
| draft_collection_reminder | send_document_email | opens email compose for the invoice | sales R + comms |
| draft_follow_up (batch ≤3) | create_follow_up | creates via crm service | crm.follow_up_tasks W |
| draft_stock_count | open stock count form | navigation + seed | inventory W |
| open_approval | ui | opens approval screen; approving happens there | approval R |

## Pseudo-tools
- `ask_user`: clarifying question with up to 5 choices (no data access).
- `remember`: proposes a memory item; saved only after the user taps "Remember".

## Never tools
SQL, shell, HTTP fetch, delete, void, post journal, post stock, send email directly, change settings or permissions.
