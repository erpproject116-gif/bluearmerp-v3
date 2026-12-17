# STOP 0 — baiko-draft-actions prep report

Date: 17 Dec 2026 (Asia/Manila). Branch: `feat/baiko-draft-actions` (local only). Base includes permission Waves 1–3 (`6dc9c2b2`, `2a661b9c`, `16cbe06a`).

## Before Step 0
- erp-create-permission-checks Waves 1–3: committed on this branch lineage.
- baiko-staging-fixes Step 3: treated as passed per prior handoff (assumed; not re-run this session).

## 0.1 Branch and OpenSpec
- Branch `feat/baiko-draft-actions` exists locally.
- `openspec/changes/baiko-draft-actions/**` and `docs/baiko/draft-actions/**` present.
- No push.

## 0.2 Inventory corrections
See `TRANSACTION-INVENTORY.md` section **Step 0 corrections** (C1–C12). Summary: Wave 1–3 routes now have write permissions; table finding #1 no longer applies to those routes. Collective invoice uses `sales.collective_invoice_list`, not a feature-named code.

### Permission codes that were "?" (resolved)
| Area | Code used |
|---|---|
| Quotation create | `quotation.quotations_new` |
| Quotation edit/delete | `quotation.quotations` |
| Quotation status | `quotation.quotations_status` |
| Sales order create | `sales_order.sales_orders_new` |
| Sales order edit/delete | `sales_order.sales_orders` |
| Sales order status | `sales_order.sales_orders_status` |
| Sales order release | `sales_order.sales_orders_release` |
| Sales create | `sales.sales_new` |
| Sales edit/delete | `sales.sales` |
| Sales status | `sales.sales_status` |
| Sales price batch | `sales.sales_price_batch` |
| Collective invoice create | `sales.collective_invoice_list` |
| Collective invoice status | `sales.collective_invoice_status` |
| PR create | `purchase_request.purchase_requests_new` |
| PR edit/delete | `purchase_request.purchase_requests` |
| PR status | `purchase_request.purchase_requests_status` |
| PO create | `purchase_order.purchase_orders_new` |
| PO edit/delete | `purchase_order.purchase_orders` |
| Supplier invoice create | `purchases.purchases_new` |
| Supplier invoice edit/delete | `purchases.purchases` |
| Partners / items | `inventory.partners` / `inventory.items` |
| Stock adjustment draft | `inventory.stock_movements` |
| Bank transfer | `finance.bank_reconciliation` |
| CRM leads / opportunities / follow-ups | `crm.leads` / `crm.opportunities` / `crm.follow_up_tasks` |

Still open (not "?"): Baiko recurring-expense Approve still checks `finance.contract_write` (Phase C fix to `finance.recurring_expenses_write`).

## 0.2b Holiday list and below-cost figure
- **Holidays:** company holiday dates come from `public.hr_holidays` (listed via HR attendance `GET /hr/holidays`). Flag only — do not block delivery dates; also flag Sundays.
- **Below-cost:** compare draft unit price to item **`purchase_price`** (`inv_items.purchase_price`). If a usable **`standard_costs`** value is present on the item, use that as the cost figure when purchase_price is zero/missing. Selling resolution still uses `inventory.ResolveSellingUnitPrice` / list / price list for "below half list" separately.

## 0.3 Lexicon
- `api/internal/modules/copilot/draftengine/lexicon_v1.json` (status: draft for John review).
- Unit test: `TestLexiconV1LoadsAndCoversRegistry` — Phase A registry types each have ≥ 3 nouns.

## 0.4 D12 worksheet
- D12 table added to `docs/baiko/PREFLIGHT.md` and `PREFLIGHT-WORKSHEET.md` between `BAIKO-EVAL:D12` markers.
- `baikoeval.RenderD12Markdown` + `FillD12RunIDs`; `baiko-eval-export` prints D12 and writes it with `--write-preflight`.
- Fake-data test: `TestRenderD12Markdown_fakeRunIDs`.

## STOP 0 — for John
Please confirm:
1. Inventory corrections C1–C12 and permission codes above.
2. Holiday = `hr_holidays`; cost = `purchase_price` then `standard_costs`.
3. OK to start Phase A (shared engine + 5 document types behind `COPILOT_DRAFT_ENGINE`).
