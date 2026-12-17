# Baiko draft actions — handoff package (17 Dec 2026, Asia/Manila)

**What this is:** the plan for making Baiko prepare drafts of **every kind of transaction** (not only quotations), asking short verification questions and showing where each value came from, with the user approving. Nothing posts by itself. This follows from `DIAGNOSIS.md` (why "create me a quotaion for sm seaside they want to order 5 laptops" made no draft).

Read-only so far: nothing was changed on John's PC or repo. The code was read from branch `fix/baiko-gap-fixes-step1` @ `4975b0d2`, rebuilt on the box. On 17 Dec 12:23 PM that branch had **uncommitted** Baiko UI changes (22 files changed, 6 new); they don't touch the routing or permission code this plan relies on, but Cursor must leave them alone.

**Updated 17 Dec 2026, 12:22 PM (Asia/Manila):** John's 9 decisions recorded (PLAN.md). A separate permission fix was added that runs first. Backup of the previous version: `/tmp/draft-actions-backup-before-t652` on the box.

## Files
| File | What |
|---|---|
| `README.md` | This page |
| `DIAGNOSIS.md` | Earlier diagnosis of the quotation failure (copy) |
| `PLAN.md` | Where this fits, decisions, steps with tasks/files/checks, STOPs, open items, red-team |
| `TRANSACTION-INVENTORY.md` | All 45 types with endpoint, required fields, lines, statuses, permission, branch checks, form, Baiko support today, risk, phase; plus 11 refusal groups and key findings |
| `inventory_scan.json` | Raw output of the route/handler scan behind the inventory |
| `MASTER-CURSOR-PROMPT.md` | Paste-ready prompt for Cursor in the repo (draft actions) |
| `PERMISSIONS-INVENTORY.md` | Create/edit/delete routes without a server write-permission check, with file:line and proposed permission codes |
| `permission_scan.txt` / `permission_scan.json` | Raw scan of all 504 write routes (checked / unchecked) |
| `PERMISSIONS-MASTER-PROMPT.md` | Paste-ready prompt for the permission fix |
| `openspec/changes/erp-create-permission-checks/` | proposal, design, tasks, spec for the permission fix |
| `TEST-PHRASES.md` | 135 phrases (3 per type), 20 negative tests, 5 multi-turn scripts, D12 staging table |
| `openspec/changes/baiko-draft-actions/` | proposal, design, tasks (unticked), specs: baiko-routing, baiko-draft-engine, baiko-verification, baiko-draft-types, baiko-draft-tests |

## Order and stop points
1. **erp-create-permission-checks (runs first):** P0 confirm + "who loses access" report → STOP P0 → Wave 1 (quotation, sales order, sales invoice, PO, PR, supplier invoice) → STOP P1 → Wave 2 (inventory, customers/suppliers/items, delivery/receiving actions) → STOP P2 → Wave 3 (setup, accounting setup, CRM) → STOP P3. John's OK per commit.
2. **baiko-staging-fixes:** Step 1 → 2 → 3 (QA gate) → 4 → 5 (unchanged).
3. **baiko-draft-actions, after both the permission fix (at least Wave 1) and staging-fixes Step 3:** Step 0 prep → STOP 0 → **Phase A** (engine + quotation, sales order, sales invoice, PO, PR) → STOP A1 → STOP A2 (screenshots) → STOP A3 (QA gate, OK per commit) → staging D12 + D10 re-run → STOP A4 → **Phase B** (delivery, receiving, collections, supplier bills, payments, stock transfer, stock adjustment, RFQ) → STOP B1–B3 → **Phase C** in John's order: customers/suppliers/items → returns and credit memos → CRM leads → journal entries and expenses → other types → manufacturing last.

## Status
| Item | Status |
|---|---|
| Diagnosis of the quotation failure | Done (DIAGNOSIS.md) |
| Inventory of transaction types | Done from code; Cursor confirms in Step 0 |
| Permission inventory (routes without write check) | Done from code search; Cursor confirms in P0 |
| John's decisions | 9 confirmed 17 Dec 2026, 12:22 PM (PLAN.md) |
| Design, plans, OpenSpec, tests | Updated with the decisions |
| Code | Not started |
| Staging D12 | Not run |

## Still open
Permission codes marked "?"; staging site; starting branch for the permission fix; uncommitted Baiko UI work on John's PC; holiday list source; cost figure for the below-cost flag; leftover Phase C types order.
