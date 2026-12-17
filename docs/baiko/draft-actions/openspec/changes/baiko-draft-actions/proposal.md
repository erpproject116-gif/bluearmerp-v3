# Proposal — baiko-draft-actions

## Why
John asked Baiko "create me a quotaion for sm seaside they want to order 5 laptops" and got no draft. The router matches exact English phrases, so the message went to the help-guide path. The quotation draft tool only opens an empty form, and the agent's draft tools ignore their arguments (DIAGNOSIS.md, 17 Dec 2026). John wants Baiko to automate **transaction drafts with verification questions across all transaction types**, not only quotations.

## John's decisions (confirmed 17 Dec 2026, 12:22 PM Asia/Manila)
Pass marks OK + automatic fail for any wrong customer, wrong branch/company or made-up price · server write-permission fix as a separate change first (erp-create-permission-checks) · refuse payroll runs, employee records, POS for now (reason + link) · price order user → customer price list → item list price → ask; flag below half list and below cost; "same as last time" only as a choice with date and source document · form changes only to accept prefill, screenshots + OK · recurring expense on `finance.recurring_expenses_write` after listing who loses access · Phase C order: customers/suppliers/items → returns and credit memos → CRM leads → journal entries and expenses → manufacturing last · holidays flagged not blocked, Sundays flagged for deliveries · draft lifetime 2 h asking / 30 min ready, expiry offers rebuild from the same answers.

## What changes
- A shared **draft engine** with one spec per transaction type (45 types found; TRANSACTION-INVENTORY.md).
- A new **intent gate**: create/change requests (English, Taglish, typos) go to the draft engine, never to help. Questions and list requests don't create drafts. The finance-summary fallback is removed.
- **Verification**: Baiko asks only for missing or unclear values (up to 5 choices with details), remembers answers across turns, accepts changes and cancel, and shows a confirmation summary with where each value came from before the draft card.
- **Approve** opens the prefilled ERP form (nothing posts). Fresh permission, module, company and branch checks on Approve. Audit.
- Runs after the separate permission fix (erp-create-permission-checks) and baiko-staging-fixes Step 3.
- Phased rollout: A (quotation, sales order, sales invoice, PO, PR), B (delivery_receipt, collection, rfq, goods_receipt, supplier_bill, supplier_payment, stock_transfer, stock_adjustment), C (the rest). A feature flag per type.

## Impact
- Code: `api/internal/modules/copilot/draftengine/**` (new), `copilot/ask.go` (routing), `copilot/actions.go` / `docseed.go` (approve), Baiko UI components under `web/src/modules/help-assistant/**`, small additive seed hooks in module forms (with John's OK), tests and evals.
- No NAV LOCK files. No new migration planned (stop and ask if one is needed).
- Cost: about ₱0.3–0.5 per finished draft on qwen-plus, inside D5 and the ₱500 cap.
- Placement: after baiko-staging-fixes Step 3; D12 table added to the staging worksheet; D10 re-run after Phase A.
