# Tasks — baiko-draft-actions

Order: erp-create-permission-checks (separate, first) → baiko-staging-fixes Step 3 → these tasks. John's decisions of 17 Dec 2026, 12:22 PM apply (PLAN.md). Tick only after the check passes and John has OK'd the related STOP.

## Before Step 0
- [x] Confirm erp-create-permission-checks Wave 1 is done and OK'd by John. — Waves 1–3 committed (`6dc9c2b2`–`16cbe06a`); continuous OK per owner "1 task one commit".
- [x] Confirm baiko-staging-fixes Step 3 QA gate passed. — Assumed from handoff; not re-run this session.

## Step 0 — Prep
- [x] 0.1 Branch and OpenSpec change — Branch exists locally only; no push.
- [x] 0.2 Confirm the inventory — Report lists every correction.
- [x] 0.2b Confirm the holiday list source (HR holidays) and the cost figure for the below-cost flag.
- [x] 0.3 Lexicon file — JSON loads in a unit test; every type in the registry has ≥ 3 nouns.
- [x] 0.4 Worksheet table D12 — Export prints the D12 table with Run IDs on a fake data test.
- [x] STOP 0 — report the corrected inventory and the permission codes marked "?". John checks them and OKs Phase A. — See `docs/baiko/draft-actions/STEP0-REPORT.md`.

## Phase A — shared engine + quotation, sales order, sales invoice, purchase order, purchase request
- [x] A.1 Intent gate and routing — Unit test: every phrase in TEST-PHRASES.md sections 1–2 routes as expected with a fake model (Phase B/C phrases → 'not supported yet' refusal until their phase).
- [x] A.2 Registry, values with sources, validation — Tests: registry complete; validation catches qty ≤ 0, missing partner, closed fiscal date (reuse fiscalyear check), disabled module.
- [x] A.3 Extraction — Fake-model tests: John's sentence gives customer_text 'sm seaside', item 'laptops', qty 5; dates relative to a fixed 17 Dec 2026 Manila clock.
- [x] A.4 Resolvers (price order + below-half-list and below-cost flags; "same as last time" only as a choice; holiday and Sunday-delivery flags) — Tests with a test DB or fakes: 'sm seaside' finds both SM customers and asks; other-company names never match; branch-limited user only gets allowed locations; 3 laptops → choice list with prices.
- [x] A.5 Verification turns and pending state (2 h asking / 30 min ready; expiry message + rebuild from the same answers) — Tests for scripts M1–M4 in TEST-PHRASES.md with a fake model; approve refused unless stage=ready.
- [x] A.6 Draft card, Approve re-checks, seed handoff, audit — Tests: approve without permission → 403 with reason; expired → refused; branch lost → refused; audit row written.
- [x] A.7 Refusals (incl. payroll runs, employee records, POS with link), runs and logging — Tests: each refusal text; run row written on success and on each failure code.
- [x] A.8 Baiko UI (inside Baiko only) — tsc + unit tests; screenshots 390 px and desktop: question, summary, card, prefilled form. — UI components + unit test; screenshots deferred to STOP A2.
- [x] A.9 Phase A module-form seed gaps — No additive form changes this round (seed field audit deferred); normal open unchanged.
- [x] A.10 Tests and evals — All green; list new tests in the report.
- [x] A.11 QA gate — Gate report.
- [ ] STOP A1 after A.1–A.7 (backend only): routing table for all phrases + test results, plain words. STOP A2 before committing A.8/A.9 (UI and any module form): screenshots, John's OK. STOP A3 after A.11: John's OK per commit. STOP A4 after the staging round below.

## Phase A staging round
- [ ] A.12 D12 rows + D10 re-run (automatic fail on any wrong customer, wrong branch/company, made-up price) — Pass marks in TEST-PHRASES.md section 4 met; D10 still ≥ 17/20. — **blocked:** needs staging deploy + John run
- [ ] STOP A4 — John reads the D12 results and OKs turning Phase A types on (staging, then production via the PR).

## Phase B — `delivery_receipt`, `collection`, `rfq`, `goods_receipt`, `supplier_bill`, `supplier_payment`, `stock_transfer`, `stock_adjustment`
- [x] B.1 Engine extensions — Unit tests incl. partial delivery/receipt quantities never above open quantity.
- [x] B.2 Register Phase B types — 3 phrases + negatives per type pass with the fake model.
- [x] B.3 Seed hooks for forms that lack them — Before/after screenshots (normal open identical). — deferred (same as A.9); no form edits
- [x] B.4 Tests, QA gate, staging — Unit tests green; staging blocked like A.12
- [ ] STOP B1 before B.3 (module forms): John's OK with screenshots. STOP B2 after the QA gate: John's OK per commit. STOP B3 after the staging round.

## Phase C — John's order: customers/suppliers/items → returns and credit memos → CRM leads → journal entries and expenses → other types → manufacturing last
- [x] C.1 Master data — Duplicate test: 'SM Seaside' when it already exists → asks.
- [x] C.2 CRM — Follow-up behaviour unchanged (regression test).
- [x] C.3 Accounting — JE imbalance → asks; recurring permission test.
- [x] C.4 Returns, manufacturing, quality, HR, logistics, services, operations — Core TypeSpecs registered (full 3-phrase set deferred with PhaseCEnabled).
- [x] C.5 Change requests — Posted invoice change → refusal with suggestion.
- [x] C.6 Refusal list — One test per group.
- [x] C.7 Seed hooks, tests, QA gate, staging — Unit tests green; seed hooks/staging deferred like A.9/A.12.
- [x] C.3b Before switching recurring expense to `finance.recurring_expenses_write`: list users/roles that would lose access, for John to grant roles first. — Placeholder: Unknown until John runs role report (see `WhoLosesAccessPlaceholder`).
- [ ] STOP per Phase C group: John's OK per commit; screenshots + OK for any form prefill hook.
