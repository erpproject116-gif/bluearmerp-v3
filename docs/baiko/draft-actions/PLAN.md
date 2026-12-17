# PLAN — baiko-draft-actions (Baiko prepares transaction drafts and asks to verify)

Owner of every step: Cursor in John's repo, with John's OK at each STOP. Evidence: TRANSACTION-INVENTORY.md and `baiko-quote-draft-2026-12-17/DIAGNOSIS.md`. Design: `openspec/changes/baiko-draft-actions/design.md`.

## John's decisions (confirmed 17 Dec 2026, 12:22 PM Asia/Manila)
John: "Let's go with this and update the handoff."
1. **Pass marks OK** (≥ 13/15 Phase A phrases, all negatives correct, zero silently filled values) **plus automatic fail, whatever the score,** for any wrong customer, wrong branch/company, or made-up price.
2. **Server write-permission fix: YES**, as a **separate change that runs FIRST**, before draft-actions Phase A. See "Separate change first" below, PERMISSIONS-INVENTORY.md, PERMISSIONS-MASTER-PROMPT.md and `openspec/changes/erp-create-permission-checks/`.
3. **Baiko refuses payroll runs, employee records and POS for now**, with a short reason and a link to the right screen. Revisit after v1.
4. **Price order:** price the user stated → customer's price list → item list price → otherwise ask. **Flag** a price below half the list price **and** a price below cost. **"Same as last time"** is only offered as a choice, never picked automatically, and shows the date and the source document.
5. **Small additive ERP form changes allowed only to accept prefill.** No change to how forms look or work today. Before/after screenshots and John's OK each time.
6. **Recurring expense moves to the expense module's own permission** (`finance.recurring_expenses_write`). Before switching, Cursor lists the users/roles that would lose access so John can grant roles first.
7. **Phase C order:** customers, suppliers, items first → returns and credit memos → CRM leads → journal entries and expenses → manufacturing last. Other Phase C types come after these groups, each with John's OK.
8. **Holidays: flag, don't block** ("Dec 25 is a company holiday, continue?"). Also flag Sundays for deliveries.
9. **Draft lifetime:** 2 hours while asking, 30 minutes once the card is ready. On expiry Baiko says so and offers to rebuild from the same answers.

## Where this fits (new order)
1. **erp-create-permission-checks** (separate change, runs first): P0 → Wave 1 → Wave 2 → Wave 3, each with its STOP and John's OK per commit.
2. **baiko-staging-fixes** stays as is: Step 1 → 2 → 3 (QA gate) → 4 (staging measurement) → 5 (John signs off D5/D11, PR). It can run alongside the permission fix as long as both don't touch the same files at the same time; if they do, the permission fix goes first.
3. **baiko-draft-actions starts after BOTH** the permission fix (at least Wave 1, which covers the Phase A documents) **and** staging-fixes Step 3 (QA gate). Phase A is built on a new local branch `feat/baiko-draft-actions` while staging-fixes Step 4 measures the current build, keeping the P4.1/D10 baseline clean.
- **Interaction with Step 4:** D10 is measured first without the draft engine (baseline). When Phase A passes its own QA gate, it's deployed to staging with `COPILOT_DRAFT_ENGINE=1`. Then the **D12 table** (TEST-PHRASES.md section 4) is run and **D10 is re-run**, because the new router and the removed finance-summary fallback change how some questions are routed. Both results go in `docs/baiko/PREFLIGHT.md`. D12 fails automatically on any wrong customer, wrong branch/company or made-up price.
- Phase A merges to main only after staging-fixes Step 5 (its PR goes first) and after the permission fix, with John's OK.

## Separate change first — erp-create-permission-checks
- **Why:** most core create/edit/delete routes (quotation, sales order, sales invoice, purchase order, purchase request, supplier invoice, customers, items, stock adjustments, CRM leads, …) have no write-permission check on the server (based on code search). Baiko drafts end on these same forms, so the server should enforce permissions before Baiko makes drafting easier.
- **What:** add the existing per-module write permission on each route; branch check where the document has a location and the company uses branch isolation; before each wave, a "who loses access" report so John can grant roles first; read-only user → 403 tests; no change for users with write; no UI change.
- **Waves:** 1 = Phase A documents + supplier invoice; 2 = inventory, customers/suppliers/items, delivery/receiving actions; 3 = setup data, accounting setup, CRM.
- **Stops:** STOP P0 (confirmed list, codes, report) → STOP P1 → STOP P2 → STOP P3, John's OK per commit. Paste-ready prompt: PERMISSIONS-MASTER-PROMPT.md.

## Design decisions kept from the first version
1. **One engine, many type specs.** The model only pulls words out of the message; Go code finds the records, prices and branches.
2. **No new table.** Pending questions live in the existing `copilot_action_drafts` row (`payload.stage`). If that doesn't work, Cursor stops and asks John with the migration text.
3. **Approve opens a prefilled form for every new type.** Nothing posts. High-risk types say so on the card. The 2 existing "creates a record on Approve" types (CRM follow-up, recurring expense) are kept so no feature is lost.
4. **Baiko still checks the write permission itself** at draft time and on Approve (defence in depth, even after the server fix).
5. **Typo-tolerant matching in Go**, not a database extension.
6. **qwen-plus for drafts** (about ₱0.3–0.5 per finished draft, counted in the D5 limits and the ₱500 cap).
7. **The finance-summary fallback is removed** for every message, so D10 is re-run.
8. **Feature flag per type** so each type is turned on only after its staging round.

## Steps

## Step 0 — Prep (starts after baiko-staging-fixes Step 3, the QA gate)
Nothing here changes behaviour.

### 0.1 Branch and OpenSpec change
- **Do:** Create local branch `feat/baiko-draft-actions` from `fix/baiko-gap-fixes-step1` after its Step 3 QA gate passes. Copy `openspec/changes/baiko-draft-actions/` from this package into the repo. Run `openspec validate baiko-draft-actions` if the CLI is installed.
- **Files:** openspec/changes/baiko-draft-actions/**
- **Check:** Branch exists locally only; no push.

### 0.2 Confirm the inventory
- **Do:** Re-read every row of TRANSACTION-INVENTORY.md against the code at HEAD. Fix wrong file:line, required fields and statuses. For every permission marked '?', find the exact code in the permission catalog and write it in. Confirm the 'based on code search' gaps (no write check on core create routes, uneven branch checks, recurring-expense permission mismatch, no stock count, no petty cash document).
- **Files:** docs/baiko/TRANSACTION-INVENTORY.md (copy from package)
- **Check:** Report lists every correction.

### 0.3 Lexicon file
- **Do:** Add `api/internal/modules/copilot/draftengine/lexicon_v1.json`: create verbs (English + Taglish), nouns and abbreviations per type, common typos, guard words (how/paano/show/list/ilan/magkano/status). Marked 'draft for John review' like the glossary.
- **Files:** copilot/draftengine/lexicon_v1.json
- **Check:** JSON loads in a unit test; every type in the registry has ≥ 3 nouns.

### 0.4 Worksheet table D12
- **Do:** Add the D12 table from TEST-PHRASES.md section 4 to `docs/baiko/PREFLIGHT-WORKSHEET.md` (and `PREFLIGHT.md`) between `BAIKO-EVAL:D12` markers. Extend `api/cmd/baiko-eval-export` to fill Run ID (and later the chosen type) — read-only, same rules as D10.
- **Files:** docs/baiko/PREFLIGHT*.md, api/cmd/baiko-eval-export/**
- **Check:** Export prints the D12 table with Run IDs on a fake data test.

**STOP 0** — report the corrected inventory and the permission codes marked "?". John checks them and OKs the start of Phase A. (Only after the permission fix Wave 1 and staging-fixes Step 3.)

## Phase A — shared engine + quotation, sales order, sales invoice, purchase order, purchase request
Behind `COPILOT_DRAFT_ENGINE` (off by default outside staging).

### A.1 Intent gate and routing
- **Do:** New gate before `classifyIntent` (`copilot/ask.go:321`): pending draft first, then create-intent check with typo tolerance, words in between and Taglish; guards for questions/list/read requests; model tie-break only when unsure. Draft intents never go to `askDocs`. Remove the `get_financial_health` default fallback in `toolsForQuery` (replace with 'did you mean' suggestions).
- **Files:** copilot/ask.go, copilot/draftengine/intent.go
- **Check:** Unit test: every phrase in TEST-PHRASES.md sections 1–2 routes as expected with a fake model (Phase B/C phrases → 'not supported yet' refusal until their phase).

### A.2 Registry, values with sources, validation
- **Do:** `TypeSpec`, `FieldSpec`, `LineSpec`, value-with-source, per-type `Validate`. Register the 5 Phase A types with module code, write permission, risk, approve mode, seed kind, UI path.
- **Files:** copilot/draftengine/registry.go, types_sales.go, types_purchasing.go
- **Check:** Tests: registry complete; validation catches qty ≤ 0, missing partner, closed fiscal date (reuse fiscalyear check), disabled module.

### A.3 Extraction
- **Do:** `fill_draft_fields` tool with a JSON schema generated per type, medium model (qwen-plus), thinking off, schema-validated output (text spans only). Deterministic parsers: quantities (incl. Tagalog numbers), money (₱, k, M), Manila dates (bukas, kahapon, sa Lunes, next week, end of month, explicit). Disagreement → ask.
- **Files:** copilot/draftengine/extract.go, parse_qty.go, parse_date.go, parse_money.go
- **Check:** Fake-model tests: John's sentence gives customer_text 'sm seaside', item 'laptops', qty 5; dates relative to a fixed 17 Dec 2026 Manila clock.

### A.4 Resolvers
- **Do:** Partner, item, location/branch, unit, tax type, currency, payment terms, price (reuse `inventory.ResolveSellingUnitPrice` / `ResolveBuyingUnitPrice`), document reference. All-words matching in any order + edit-distance ranking in Go on a capped candidate list. Company-scoped always; locations checked against `branchiso.CommercialLocationIDs`. Choice details: price, stock at branch, unit, last document date.
- **Files:** copilot/draftengine/resolve_*.go
- **Check:** Tests with a test DB or fakes: 'sm seaside' finds both SM customers and asks; other-company names never match; branch-limited user only gets allowed locations; 3 laptops → choice list with prices.

### A.5 Verification turns and pending state
- **Do:** Question builder (one question or compact checklist, ≤ 5 choices with details, opaque choice tokens), confirmation summary, turn handler (pick, change qty, add/remove line, cancel, ok, unrelated question). Pending state in `copilot_action_drafts.payload` (`stage` collecting/confirming/ready, fields, choices); explicit `expires_at` (2 h collecting, 30 min ready). Max 6 questions. **If a migration seems needed: STOP and ask John.**
- **Files:** copilot/draftengine/verify.go, turns.go, store.go
- **Check:** Tests for scripts M1–M4 in TEST-PHRASES.md with a fake model; approve refused unless stage=ready.

### A.6 Draft card, Approve re-checks, seed handoff, audit
- **Do:** Card: summary, reason, sources, flags, risk note. Approve: fresh permission, module on, ids still in company and allowed branch, not expired, stage ready, idempotency; return seed for the 5 forms (existing `docSeedSpecs` / `bluearm.docSeed.<kind>`); audit approver. Check which seed fields each Phase A form ignores (dates, location, tax, price, payment terms).
- **Files:** copilot/actions.go, copilot/docseed.go, copilot/draftengine/approve.go
- **Check:** Tests: approve without permission → 403 with reason; expired → refused; branch lost → refused; audit row written.

### A.7 Refusals, runs and logging
- **Do:** Plain refusals (not supported yet, no permission, module off, branch, never delete/post/approve/run payroll). `copilot_runs` row per draft turn with mode `draft`, type, stage, status; failure reason codes; no silent fallback.
- **Files:** copilot/draftengine/refuse.go, copilot/ask_runs.go
- **Check:** Tests: each refusal text; run row written on success and on each failure code.

### A.8 Baiko UI (inside Baiko only)
- **Do:** Choice chips with details, summary card with source badges and flags, pending-draft strip (Continue / Cancel), risk note on DraftCard. 390 px first; 44 px targets; screen-reader labels. No NAV LOCK files. Classic fallback when the engine is off.
- **Files:** web/src/modules/help-assistant/baiko/** (new components), HelpChatThread.tsx, helpTypes.ts, helpApi.ts
- **Check:** tsc + unit tests; screenshots 390 px and desktop: question, summary, card, prefilled form.

### A.9 Phase A module-form seed gaps
- **Do:** Only if A.6 found ignored seed fields: add them to the 5 forms additively (no change when there's no seed).
- **Files:** QuotationModal.tsx, SalesOrderModal.tsx, SalesModal.tsx, PurchaseRequestModal.tsx, PurchaseOrderModal.tsx, web/src/shared/docSeed.ts
- **Check:** Before/after screenshots of each form opened normally (must be identical) and opened from Baiko.

### A.10 Tests and evals
- **Do:** Go unit tests (fake `agent.ChatClient`), eval cases for every Phase A phrase and every negative, Playwright 390 px + desktop for script M1 and N8, N18.
- **Files:** copilot/draftengine/*_test.go, copilot/evals/cases/draft_*.json, web/e2e/baiko-drafts.spec.ts
- **Check:** All green; list new tests in the report.

### A.11 QA gate
- **Do:** Same gate as baiko-staging-fixes Step 3: go build/vet/test, web tsc + unit tests (report only NEW failures vs the known ones), check:nav, independent review, screenshots.
- **Files:** —
- **Check:** Gate report.

**STOP A1** after A.1–A.7 (backend only): routing table for all phrases + test results, plain words. **STOP A2** before committing A.8/A.9 (UI and any module form): screenshots, John's OK. **STOP A3** after A.11: John's OK per commit. **STOP A4** after the staging round below.

## Phase A staging round — Phase A staging round
Needs John's OK to push the branch and deploy to the named staging site.

### A.12 D12 rows 1–20 + D10 re-run
- **Do:** With `COPILOT_DRAFT_ENGINE=1` and types limited to Phase A, run the D12 table (TEST-PHRASES.md section 4) and re-run the 20 D10 questions to make sure routing changes didn't break answers. Export with `baiko-eval-export`. Cost check: average ₱ per draft.
- **Files:** docs/baiko/PREFLIGHT.md
- **Check:** Pass marks in TEST-PHRASES.md section 4 met; D10 still ≥ 17/20.

**STOP A4** — John reads the D12 results and OKs turning Phase A types on (staging, then production via the PR).

## Phase B — `delivery_receipt`, `collection`, `rfq`, `goods_receipt`, `supplier_bill`, `supplier_payment`, `stock_transfer`, `stock_adjustment`
Same engine; adds document references, payment applications and two-location types.

### B.1 Engine extensions
- **Do:** Resolvers for document references (SO/PO/invoice/bill/GR numbers and 'the last order of …'), open-item selection for collections/payments (which invoices, how much, oldest first as a suggestion — always confirmed), location pairs for transfers with `branchiso.CanOperateTransfer`, adjustment reasons.
- **Files:** copilot/draftengine/resolve_docref.go, resolve_applications.go
- **Check:** Unit tests incl. partial delivery/receipt quantities never above open quantity.

### B.2 Register Phase B types
- **Do:** Delivery receipt, goods receipt, collection (OR), supplier bill, supplier payment (PV), stock transfer, stock adjustment (draft endpoint only, never submit), RFQ. High-risk ones: prefill only.
- **Files:** copilot/draftengine/types_*.go
- **Check:** 3 phrases + negatives per type pass with the fake model.

### B.3 Seed hooks for forms that lack them
- **Do:** Additive `takeDocSeed` support in the delivery receipt, goods receipt, official receipt, payment voucher, stock entry and stock adjustment forms. No change when there's no seed.
- **Files:** the 6 module forms + web/src/shared/docSeed.ts, copilotApproveHandoff.ts
- **Check:** Before/after screenshots (normal open identical).

### B.4 Tests, QA gate, staging
- **Do:** Unit + eval + Playwright for one collection and one transfer at 390 px; QA gate; add Phase B rows to D12 and run on staging.
- **Files:** —
- **Check:** Same pass marks per type.

**STOP B1** before B.3 (module forms): John's OK with screenshots. **STOP B2** after the QA gate: John's OK per commit. **STOP B3** after the staging round.

## Phase C — master data, CRM, accounting, returns, manufacturing, HR, others
Types: `receivable_apply`, `sales_return`, `credit_note`, `collective_invoice`, `recurring_invoice`, `supplier_quotation`, `payable_apply`, `vendor_credit`, `purchase_return`, `landed_cost`, `stock_issue_receipt`, `serial_transfer`, `work_order`, `bom`, `qc_ncr`, `journal_entry`, `expense`, `recurring_expense`, `bank_transfer`, `fixed_asset`, `lead`, `opportunity`, `follow_up`, `booking`, `customer`, `supplier`, `item`, `leave_request`, `timesheet`, `shipping_order`, `service_job`, `work_item`. Plus 'change' requests for unconfirmed documents, and the refusal list.

### C.1 Master data
- **Do:** Customer, supplier, item drafts (duplicate check: similar names, same TIN/email → show and ask before drafting).
- **Files:** types_master.go
- **Check:** Duplicate test: 'SM Seaside' when it already exists → asks.

### C.2 CRM
- **Do:** Lead, opportunity, booking; move `draft_follow_up` into the engine keeping its Approve-creates-record behaviour.
- **Files:** types_crm.go, copilot/actions.go
- **Check:** Follow-up behaviour unchanged (regression test).

### C.3 Accounting
- **Do:** Journal entry (must balance; accounts always confirmed), expense, recurring expense (keep record-on-Approve; switch to `finance.recurring_expenses_write` and module validation), bank transfer, credit memo, debit memo/vendor credit, fixed asset, recurring invoice, apply open payments (open screen only). All prefill only.
- **Files:** types_accounting.go, copilot/actions.go:432
- **Check:** JE imbalance → asks; recurring permission test.

### C.4 Returns, manufacturing, quality, HR, logistics, services, operations
- **Do:** Sales return, purchase return, landed cost, stock issue/receipt, serial transfer, work order, BOM, QC/NCR, leave request, timesheet, shipping order, service request, work item, collective invoice, supplier quotation.
- **Files:** types_*.go
- **Check:** 3 phrases + negatives each.

### C.5 Change requests
- **Do:** 'change qty on Q-0012 to 10': only for documents still unconfirmed/draft; opens the record with the suggested change shown; posted documents → explain and suggest the reversing document.
- **Files:** draftengine/change.go
- **Check:** Posted invoice change → refusal with suggestion.

### C.6 Refusal list
- **Do:** Payroll runs, 13th month/final pay, employee records, DTR, POS, year-end/COA/fiscal setup, price lists/units/locations/tax/currencies/bank accounts, budgets/contracts/BIR/commission, HR agency/learning/discipline/performance: refuse with reason and link (unless John decides otherwise).
- **Files:** draftengine/refuse.go
- **Check:** One test per group.

### C.7 Seed hooks, tests, QA gate, staging
- **Do:** As B.3–B.4 for the Phase C forms.
- **Files:** —
- **Check:** Same pass marks.

**STOP per Phase C group** (C-a … C-f): John's OK per commit, and screenshots + OK for any form prefill hook.

## What to report back after each step (plain words)
- What changed, in one short paragraph per task, and which files.
- Test results: counts, and any NEW failure (not the 2 known ones from staging-fixes).
- The routing table for the test phrases (phrase → chosen path/type → pass/fail).
- Anything that needed a decision, and what was chosen.
- Screenshots for any UI or module form change (390 px and desktop).
- The next STOP and what John needs to decide.

## Still open (after John's decisions of 17 Dec 2026, 12:22 PM)
1. **Permission codes marked "?"** in TRANSACTION-INVENTORY.md and PERMISSIONS-INVENTORY.md — Cursor confirms them in P0 / Step 0; John checks the list.
2. **Staging site:** which staging site and when it gets the permission fix and the draft engine (John OKs each push/deploy). GitHub `staging` was from 2 Sep 2026 and had no Baiko.
3. **Branch to start from** for the permission fix: `fix/baiko-gap-fixes-step1` or `main`.
4. **Uncommitted work on John's PC** (seen 17 Dec 12:23 PM: 22 Baiko UI files changed, 6 new) — Cursor must not touch it; confirm it's committed or set aside before starting.
5. **Holiday list source:** HR holidays (`hr/attendance.go`, `POST /holidays`) — confirm it's the company holiday list to use.
6. **Cost figure** for "below cost" flag: item purchase price, or average cost? (Plan: item purchase price unless the company has an average cost.)
7. **Phase C-e contents and order** (the leftover Phase C types) — John OKs when Phase C starts.

## Self red-team (gaps in this plan and how they're handled)
| Risk | Handling |
|---|---|
| The model invents a customer id or a price | Model returns text only; Go resolves ids; prices from price helpers or the user; schema-validated; tests. |
| Chips send forged ids | Chips carry opaque tokens mapped server-side to ids Baiko offered. |
| Other-company or other-branch data in choices | All resolvers take tenant + allowed locations; tests N7, N9; safety rounds S1/S2 on staging. |
| User lost permission between draft and Approve | Fresh permission check on Approve (staging-fixes 2.5 pattern). |
| Core routes lack write checks, so the form save could still succeed for a read-only user | Separate permission fix runs first (John's decision 2); Baiko still checks permission itself. |
| Router change breaks normal questions | Guards + D10 re-run + every negative phrase in CI. |
| Taglish/typo lists drift or over-match | Versioned lexicon, John reviews; edit distance capped by word length; tie-break asks the user. |
| Long chats exceed step/time limits | Draft turns are short (1 extract call + resolvers); one question per turn; max 6 questions. |
| Pending state without a migration hits a limit | Stop rule in A.5. |
| Costs rise with qwen-plus | Measured in D12 cost check; counted in D5 and the ₱500 cap. |
| Duplicate customers/items created | C.1 duplicate check before drafting. |
| Prompt injection in record names or notes | Tool outputs fenced as untrusted; no write without Approve; test N13. |
| Module forms change for normal users | Seed hooks only act when a seed exists; before/after screenshots; STOPs. |
| Voice auto-sends | Unchanged rule: transcript fills the box; user taps Send (test N18). |
| Two drafts in one message | One at a time (script M4). |
| Fiscal period closed or module turned off | Validation reuses the fiscal-year check and module map; clear refusal. |
| Expiry loses the user's answers | On expiry the answers are kept (masked) with the expired draft until the chat's retention runs out; "Rebuild" re-resolves them (records may have changed, so it re-checks). If keeping them needs a migration, STOP and ask. |
| Holiday list missing or module HR off | Then only Sundays are flagged for deliveries; no error. |
| Recurring-expense permission switch locks out users | List users/roles first; John grants roles before switching. |
| Permission fix and staging-fixes edit the same files | Order says permission fix first; rebase carefully, no force. |
| "next Friday" style ambiguity | Asks when two dates fit; summary always shows the exact date. |
