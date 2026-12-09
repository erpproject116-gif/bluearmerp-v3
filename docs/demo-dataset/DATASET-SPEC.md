# BluearmERP demo dataset and sample-data engine: spec v1

Status: design for review. Written 9 Dec 2026 (Asia/Manila) from a **read-only** look at
`C:\Users\John Ranel\Documents\BluearmERP\bluearmerp-v3-github\bluearmerp-v3` on LAPTOP-0PNPQC1U.
Screens behind login were **not** seen. Every claim below is labelled:

- **[V]** verified in the repo (file and line or table named)
- **[U]** unverified, so Cursor must confirm it before building on it

Copy rules for anything visitors see: no client counts, no customer quotes, no pricing, no BIR CAS/EIS
certification or "compliant" claims, no per-branch P&L claims, plain words. All names, IDs and
contacts in this dataset are fictional.

---

## 1. What exists today (summary of findings)

| Area | Today | Evidence |
|---|---|---|
| Loader | 15 SQL scripts run in order by Go (`PopulateScripts`), pinned to a tenant with the session setting `app.demo_tenant` | [V] `api/internal/modules/demodata/scripts.go:21-39`, `executor.go:28-55` |
| Trigger | Self-serve demo runs `demodata.SeedTenant` in a goroutine after provisioning, **best effort** (a failed step is skipped silently) | [V] `demoonboard/provision.go:172-180`, `executor.go:76-80` |
| Industries | manufacturing, retail, pharmacy, restaurant. Industry folders only override master data plus a "copy" overlay | [V] `scripts.go:57-66`, `sql/<industry>/` |
| Dates | Mostly `current_date`, `-1`, `-3` or `-14` days, so there is no 6-12 month history. Golden scenarios are anchored to a fixed `2025-06-15` (stale) | [V] `seed-demo-sales.sql:47,129,169`, `seed-demo-quotations.sql:49-253`, `seed-demo-golden-scenarios.sql:49` |
| GL | SQL seeds never call the Go posting code, so seeded invoices, GRs and bills have **no journal entries**. Only `fin_receipt_journal_lines` is inserted | [V] no seed inserts `fin_journal_entries`; JEs are built in Go: `platform/invoicejournal`, `platform/inventorygl`, `sales/sales_invoice_sync.go:53`, `pos/accounting.go:86`, `hr/payroll.go:443` |
| Stock | Balances are often **set** (`qty_on_hand = 50`) rather than derived from movements | [V] `seed-demo-golden-scenarios.sql:382-391` |
| Masters | Real company and brand names (Puregold, Unilever, Nestlé, San Miguel, Shopwise, Robinsons, SM North EDSA, Ayala Malls, Seda) plus filler rows such as "Wholesale Account 57" and "Warehouse Bay 42" (pagination test data), 88 locations, null addresses, no TINs | [V] `sql/retail/seed-demo-inventory.sql` (partners, locations, projects, bulk `generate_series(16,120)` and `(9,88)`) |
| Tax types | 12% VAT-inclusive, Non-VAT, **5%, 6%, 30%** (not PH). No VAT-exempt or zero-rated | [V] `seed-demo-base-config.sql` |
| Not seeded | POS, transfers, adjustments, returns, credit notes, expenses, GL, budgets, fiscal years, fixed assets, withholding, approvals (`approval_requests`), CRM leads and opportunities, RFQ, shipping and trips, price lists, categories, commissions, **all HR and payroll**, **all manufacturing** (even for the furniture template), services, booking, quality | [V] table list per script (see `coverage-matrix.csv`) |
| HR sample | A separate, manual HR sample batch already uses a **registry pattern**: `hr_sample_batches` and `hr_sample_rows(batch_id, table_name, row_id)` with `retracted_at` | [V] `api/migrations/339_hr_sample_batch.sql`, `hr/sample_data.go` |
| Users | Owner only (`store_admin`). The tenant has two roles: "Sales Team" (`member`) and "Store Admin" | [V] `provision.go:251-263`, `platform/provision/seed.go:26-31` |

### Safety findings (fix first)

1. **Fallback to real tenants.** Every seed, purge and verify script does
   `case when app.demo_tenant is empty then array['DEMO000','BLUEARM']`. `BLUEARM` is the default
   **lead-gen and CMS home tenant** (`config.go:85-86`). One run without the session setting purges or
   seeds that tenant. [V] `purge-demo-data.sql` header, all `seed-*.sql`
2. **Base config hits every tenant.** `seed-demo-base-config.sql` inserts tax types into **all
   tenants** when `app.demo_tenant` is empty (`where v_target is null or t.id = v_target`). [V]
3. **Outbound comms.** `seed-demo-comms.sql` writes mail and sent-message rows. Existing seeds use
   `@example.ph`, which is a registrable domain. [U] whether outbound email is blocked for `is_demo` tenants.
4. **Public default demo password** in the web bundle (`SignInPage.tsx:100-101`). [V]

---

## 2. One story: Duyan Home & Grocery Trading Corp. (fictional)

Full details are in `story.json`. A multi-branch grocery and household retailer in Metro Cebu also
supplies sari-sari stores, carinderias, school canteens and small hotels on credit terms.

- **Branches** (`inv_locations`): CEB Cebu City (Brgy. Lahug), MND Mandaue (Brgy. Subangdaku), LLC
  Lapu-Lapu (Brgy. Pusok), WH1 Mandaue Warehouse (Brgy. Tipolo), TRN In Transit.
- **Cast** (`master/employees.csv`): owner Mark Abella, bookkeeper Jenny Bacalso, purchasing Rodel
  Cañete, branch managers Kristine Durano (CEB), Jayson Enad (MND) and Mary Ann Fernandez (LLC),
  3 cashiers and 3 stock clerks per persona demo, plus warehouse and delivery staff. 26 people, 1 resigned.
- **Customers** (`master/customers.csv`): 50 credit accounts with terms of 7, 15 or 30 days and credit limits,
  payer profiles (`on_time`, `late_15`, `late_45`, `partial`), one walk-in customer and one ecozone exporter (`C9001`) as the
  **zero-rated** case.
- **Suppliers** (`master/suppliers.csv`): 12 active and 1 inactive. One cooperative is **non-VAT**
  (purchase-side Non-VAT case).
- **Products** (`master/products.csv`): 79 SKUs in 12 categories with `CAT-NNN` codes, PHP cost and
  price, `vat_class` V12 or **VEX** (rice, fresh eggs, onions and garlic are VAT-exempt), reorder
  levels, seasonality tags and fake barcodes.

**Fake-looking IDs on purpose**, so they never match a real person or company: TINs `999-xxx-xxx-00000`,
SSS and PhilHealth `00-...`, Pag-IBIG `0000-...`, mobiles `+63 917 555 xxxx`, emails `@*.demo.example`
(the `.example` TLD is reserved by RFC 2606). Company names must still pass a name check before launch.

### Relative dates (never stale)

- `anchor = (now() at time zone 'Asia/Manila')::date` in SQL, or `time.Now().In(manila)` in Go. **Never use
  `current_date` on a UTC server.** Between 00:00 and 08:00 Manila the UTC date is still yesterday.
- History covers `anchor - 12 months` through `anchor`. Only due dates, PO expected dates, scheduled
  receipts and the open payroll cutoff may be in the future.
- Seasonality is keyed to the **calendar month of each generated date**. A 12-month window always
  contains one December (index 1.45) and one January (Sinulog spike at CEB). See `master/sales_patterns.json`.
- Holidays come from rules (`master/holidays_rules.json`). Movable holidays use a per-year table when
  present.
- Fiscal years and periods (`fin_fiscal_years`, `fin_fiscal_periods`) must exist for every calendar
  year in the window. Periods before last month are closed, and last month and the current month are open. [U] Confirm the
  period table columns and close rules.

### Scenarios that make every screen and red flag have something to show

From `story.json` → `red_flags_today_targets`:

- 6 or more overdue invoices in the 31-60 and 61-90 day buckets, 1 customer over the credit limit, 5 or more open partial payments
- 8 or more SKUs under reorder (5 or more at LLC), 2 transfers in transit (WH1→LLC, CEB→MND), 1 stock adjustment waiting
- POs in **every** status the PO table allows. [U] One check constraint lists `draft, for_approval,
  approved, in_transit, received, released, closed, cancelled`, so confirm it belongs to `po_purchase_orders`.
- 4 or more approvals waiting (`approval_requests`, `pr_approvals`), 5 or more voided POS tickets, returns with credit notes
- An open POS shift at each branch today, the current payroll cutoff in draft, last month closed

### PH money rules used by the generator

**VAT (12%).** On a VAT-inclusive price P: `net = round(P / 1.12, 2)` and `vat = P - net`. Rounding is per line,
and invoice VAT is the sum of the line VAT. **VAT-exempt** lines carry 0 VAT and post to sales only.
**Zero-rated** lines (customer `C9001` only) carry 0 VAT but are reported as zero-rated sales. Input VAT
comes from VAT-registered suppliers only. The data shows the cases; the product makes **no** compliance claim.
[U] Whether `quo_tax_types.tax_mode` can tell exempt from zero-rated. If it cannot, use two
`none`/0% codes with distinct names (see `master/tax_types.csv`).

**Payroll** (`master/payroll_rules_reference.json`, reference only). The generator must read the app's
`hr_statutory_packages.config` when present and fall back to the reference only for building fixtures.
Golden test values (semi-monthly; statutory deductions taken in the 2nd cutoff, withholding on the monthly
basis split evenly):

| Employee | Monthly basic | SSS EE / ER | PhilHealth EE / ER | Pag-IBIG EE / ER | Monthly WHT | Monthly net |
|---|---|---|---|---|---|---|
| Cashier E0007 | 15,500.00 | 775.00 / 1,550.00 | 387.50 / 387.50 | 200.00 / 200.00 | 0.00 | 14,137.50 |
| Bookkeeper E0002 | 28,000.00 | 1,400.00 / 2,800.00 | 700.00 / 700.00 | 200.00 / 200.00 | 729.90 | 24,970.10 |

Bookkeeper WHT: taxable per cutoff is (28,000 − 2,300) / 2 = 12,850, and 0.15 × (12,850 − 10,417) = 364.95, so 729.90
per month. Employer SSS EC is left out of the fixture. [U] Whether the app adds EC and whether it
splits deductions per cutoff. Use the app's own rule and update the golden values in the test,
not the reverse. **13th month** = basic earned Jan-Dec ÷ 12, paid by Dec 24 as an `hr` special run
(`/hr/special-runs`, [V] `hr/special_runs.go` exists). Wages are at or above the Region VII minimum. [U] Check the current wage
order before launch.

**Payment mixes**: POS tenders cash 58%, GCash 24%, Maya 7%, QR Ph 4%, card 7%. [V] `pos_tenders.tender_type`
allows `cash, gcash, maya, qrph, card, bank_transfer, other`. B2B receipts go to `fin_official_receipts.payment_method`.
[V] The base constraint is `cash, check, bank_transfer`, and a later migration adds `note, other, card`. GCash or Maya B2B
payments are recorded as `bank_transfer` with a `GCASH-...` reference, posted to account 1033.

### The ledger must tie out

Opening entry at T-12m: Owner's Capital 3010, Cash in Bank 1030 and 1031, Equipment 1500, Inventory 1200 (through
an opening stock receipt, so stock movements exist). After that, **every** document gets its JE from the
app's own posting code (section 4). Required ties at "today" (tolerance 0.00):

| Check | Rule |
|---|---|
| Trial balance | Σ debit = Σ credit over `fin_journal_entry_lines` for posted entries |
| Balance sheet | Assets = Liabilities + Equity, including 3099 current-year P/L |
| AR | GL 1100 = Σ open balance of posted `sa_sales` on credit, after `fin_receipt_applications` and credit notes |
| AP | GL 2010 = Σ open `fin_supplier_invoices` after `fin_payment_applications` and vendor credits |
| Inventory | GL 1200 = Σ(qty × cost) from `inv_stock_movements` valuation **only if** inventory GL is on. [U] `tenant_process_policies.inventory_gl_hybrid_enabled` (set in `provision.go:288+`) |
| Stock | `inv_item_location_balances.qty_on_hand` = Σ `inv_stock_movements` per item and location, with no negatives |
| VAT | GL 2030 = Σ output VAT on sales minus returns; GL 1310 = Σ input VAT on purchases and expenses |
| Cash | GL 1010, 1030-1033 = receipts − payments ± transfers; bank lines match the reconciliation screen |
| Payroll | GL 5100 = Σ gross; 2050 = Σ (EE + ER) − remitted; 2040 = Σ WHT − remitted |

Chart of accounts: reuse `seed_ph_sme_chart_of_accounts` [V] (migration 226). It is copied in
`master/chart_of_accounts.csv`. Four optional accounts are marked PROPOSED. Accounts 1031 and 1032 use real bank names ("BDO", "BPI").
This is a user decision: keep them (it is the app's default CoA for real tenants) or rename them for demo tenants only.

---

## 3. The sample-data engine: one engine, three states

### States

| | **Guest demo** (no signup) | **Trial** (signup, 14 days) | **Paid** |
|---|---|---|---|
| How it starts | One click: "Try the demo" | Sign up, then choose "Start empty" or "Start with sample data" | Converted from trial |
| Sample data | Pre-loaded (pooled workspace, see 3.4); the whole workspace is the sample world | Opt-in: **Load sample data** | **Load allowed at any time**, even with real posted data. Sample and real stay in two separate worlds (3.1, 3.6) |
| Remove sample data | Hidden ("Reset demo" instead) | Any time: **Remove sample data** | Any time; real data stays byte-identical |
| Lifetime | 24 h after claim (2 h idle sign-out) | 14 days, then the expiry flow from the onboarding audit | n/a |
| Cleanup | Pool job deletes the tenant (cascade) | Existing `cleanup.go`, plus a 7-day grace | Never automatic |
| Engine call | `sampledata.Load(tenant, "ph-retail-v1")` at pool warm-up | Same call from the button | Same call |
| Convert | "Start a free 14-day trial" opens the **existing** trial signup and makes a **new, empty** trial workspace (optional sample load). Guest data never carries over | "Go live" checklist suggests Remove | - |

### 3.1 Tagging and the two worlds (decided; revised 9 Dec 2026)

Sample data can be loaded into **any** workspace at **any** time, including a paid workspace with real posted data. So sample and real rows are kept apart by construction.

- **New tables** in one additive migration (the latest migration seen is `345_tenant_public_careers_slug.sql` [V]; use the next free number).
  - `sample_batches(id, tenant_id, dataset_code ['ph_retail'], dataset_version, tier, anchor_date, status ['loading','loaded','removing','removed','failed'], progress jsonb, error, idempotency_key, requested_by_user_id, created_at, finished_at, removed_at)`
    with a unique partial index `(tenant_id) where status in ('loading','loaded','removing')`: one active batch per workspace.
  - `sample_batch_rows(batch_id, table_name, row_id, seq, primary key(batch_id, table_name, row_id))`, generalising the HR precedent `hr_sample_rows` [V].
  - `sample_batch_files(batch_id, storage_bucket, object_path)`.
- **Every table the engine writes gets `sample_batch_id bigint null`**, including line tables, `fin_journal_entry_lines`,
  `inv_stock_movements` and `inv_item_location_balances`. (The first draft tagged headers only. That cannot keep sample money out of reports that read line tables directly.)
- **Write-time tagging by one generic trigger**: the engine sets `app.sample_write_batch` (transaction-local) and the trigger tags and registers every row the app's posting code writes. Real requests never set it, so real rows stay untagged.
- **World rule (enforced centrally, P03B):** a request sees one world, `real` (default, `sample_batch_id is null`) or `sample`. Postgres row-level security policies on every tagged table apply this to all reads and writes through the app's database role. Missing or unknown mode means `real`. Guest workspaces are always `sample`.
- **Closed world:** sample documents use only sample masters (items, partners, locations, employees) plus shared settings (tenant, users, chart of accounts, tax settings). A database trigger rejects a real row that references a sample row (error `SMP01`).
- Why a registry **and** a column: the registry removes exactly what was created; the column makes the policies, badges and link guards cheap.

### 3.2 Load and remove rules

- **Who:** owner or admin only, through the new permission `settings.sample_data`, checked in the handler and in the service. Both actions are written to the audit log (`audit.LogSync` [V] with `sample_data.load` and `sample_data.remove`).
- **Load** runs as a background job with progress (`sample_batches.progress = {step, done, total}`) under a per-tenant advisory lock. Steps commit in chunks. Load is idempotent: the same `idempotency_key` returns the existing batch, and a second Load while one is active returns 409. A failed or killed load leaves status `failed`; retry first runs Remove on the partial batch.
- **Remove** sets `removing`, deletes tagged rows in reverse insert order in chunks (journal lines, journal entries, applications, lines, headers, movements and balances, masters), then deletes files after the commit and sets `removed`. It is idempotent and allowed at any time. Sample stock movements touch only sample items at sample locations, so **no real balance is recomputed**. Journal entries are deleted, not voided, so no reversal entries appear.
  If Remove ever finds a real row that references a sample row, it **aborts and changes nothing** (this should be impossible once the link guard exists).
- **Numbering:** sample documents use their own series (`SMP-SI-000123`, `SMP-PO-...`, `SMP-OR-...`) from counters whose keys start with `smp:`. They never advance `tenant_code_sequences` or `tenant_daily_sequences` [V tables], so real OR, SI, PO and DR numbering has no gaps. [U] The exact number-generation code is a confirm-first item in P03.
- **Editing a sample record:** allowed in sample view (if writable). Anything added while viewing sample data is tagged and removed with the batch. The Remove dialog says so.
- **Linking real to sample:** a **hard error** everywhere, for masters and documents (a real payment against a sample invoice, a real invoice for a sample customer, a real stock entry for a sample item). There is no promotion step. Real records use the user's own masters.
- **When Load is allowed:** guest, trial and paid, always (owner decision). Justification: with two enforced worlds, sample rows cannot enter real books, so there is no reason to restrict it. Remove is always allowed.
- **Period close, year-end close, statutory exports, remittances, outbound messages and plan usage** run only on the real world. In sample view they return a plain "Not available while viewing sample data" error.

### 3.3 Generation approach (decided: deterministic generator, not static dumps)

- New Go package `api/internal/modules/sampledata` (new): `Load`, `Remove`, `Status`, plus a dataset
  `ph_retail_v1` that reads the CSV and JSON files in this folder (embedded with `go:embed`, like `demodata` [V]).
- **Fixed seed per dataset version** (`hash(dataset_code, version)`), so every workspace gets the same story and the
  same amounts. Only the anchor date differs. A determinism test hashes the output.
- **Writes through the app's own posting code** so the GL ties:
  - `sales.SyncSalesInvoiceJournalFromDefaultsTx` [V] `sales/sales_invoice_sync.go:53`
  - `invoicejournal.SyncTx` [V] (already used by `pos/accounting.go:86`, `finance/purchase_invoice.go:441`, `finance/expense_journals.go:74`)
  - `inventorygl.PostReceiptTx / PostIssueTx` [V]
  - payroll `postPayrollAccrualJE` [V] `hr/payroll.go:443` (unexported, so add an exported wrapper)
  - [U] Which function posts official receipts and payment vouchers, and whether sales stock movements come from `sales/sales_stock.go` [V exists].
    Confirm by reading the HTTP handlers and call the same service functions, **not** the handlers.
- **Tiers**: `lite` is about 3 months and about 1,500 documents (target under 30 s; hard fail over 60 s) for trial "Load sample data". `standard` is
  12 months (`volumes.csv`) for guest pool warm-up, where speed matters less. Measure both. These are targets, not measurements.
- **Why not clone or static dumps**: dumps go stale and need id remapping across about 60 tables. A pre-warmed guest pool hides
  generation time without cloning. Cloning can be revisited if pool refill cannot keep up.
- The existing SQL chain (`demodata`) stays for internal QA tenants only, after the safety fixes. New demos do not use it.

### 3.4 Guest demo

- `POST /api/v1/demo/guest` (public; new route next to `demoonboard.RegisterRoutes` [V] `api/cmd/server/main.go:140`).
  - **Bot checks (decided):** Cloudflare Turnstile in invisible mode, verified on the server with `TURNSTILE_SECRET_KEY`. There is no captcha in the repo today [V].
    Rate limits with the existing `ratelimit.NewFixedWindow` and `ClientIP` [V] `platform/ratelimit/limiter.go:23,50`: 3 per hour per IP,
    a daily global cap, and a cooldown when the pool is empty.
  - **Session (decided: do what works):** use Supabase anonymous sign-in (`signInAnonymously`, available in the repo's `@supabase/supabase-js ^2.108.2` [V]) when the project allows it; `supabase/config.toml` [V] does not enable it, so P07 checks it first on staging. If the check fails, use a **server-issued short-lived guest session**: the server creates a throw-away Supabase user with the admin API (`SUPABASE_SERVICE_ROLE_KEY` [V in `.env.example`]) and signs in once. The server never mints its own JWT. Default: anonymous sign-in if the check passes, else the server session. `provision.go:44-49` currently requires an email claim, so the guest path must skip that.
  - **Claim**: `update tenants set pool_status='claimed', demo_expires_at=now()+interval '24 hours' where id = (select id from
    tenants where is_demo and demo_kind='guest' and pool_status='ready' order by id for update skip locked limit 1)`.
    New columns `demo_kind`, `pool_status` [U]. Then link the user.
- **Pool job** (same secret header as `postCleanup` [V] `cleanup.go:15-23`): keep N ready workspaces, delete unclaimed ones
  older than 24 h (their dates go stale) and delete claimed ones that have expired.
- **Guest limits**: no outbound email, SMS or webhooks; no user invites; small upload cap; exports capped.
- **Guest workspaces** are sample-only: their view mode is fixed to `sample`.
- **Convert to trial** (revised after re-checking the repo): a trial already exists. `POST /api/v1/platform/trial/provision` [V]
  (`api/internal/platform/onboard/routes.go:42,151`) creates a real workspace on plan `trial_90d`, and migration
  `280_platform_trial_14_days.sql` [V] sets it to 14 days. It also applies a commercial setup lock
  (`api/internal/platform/day1commercial/day1.go` [V]). So converting means running that existing signup and getting a **new, empty**
  trial (with an optional sample load). The guest workspace is not upgraded in place, because that would mix an anonymous
  `is_demo` workspace with billing records and real data.

### 3.5 Central guard: how real data stays clean (red-team notes)

- **Fail-closed default:** any code that sets no mode (jobs, cron routes, future code) sees only real rows.
- **Row-level security needs a role that does not bypass it.** The API connects as `postgres` over a direct connection [V `config/resolve.go:26`]; on Supabase that role can bypass policies. So the pool switches to a new role `bluearm_app` after connecting. P03B checks this first. If it cannot be done, the fallback is a Go scope helper plus a CI test that scans SQL strings for tagged tables.
- **Known holes the guard tests target:** views and security-definer functions run as their owner (policies skip them; none were found in migrations [V]); materialized views; cached report results (`aggcache`, `ttlcache` keys had no mode [V]); soft references (text codes and JSON ids are not covered by foreign keys); a second database pool; pooled-connection leakage between requests; forged `X-Sample-View` header values.
- **The main proof is a differential test:** two workspaces with identical real data, sample loaded into one; every GET route and export returns identical output in real view.

### 3.6 Isolation (sample data never mixes with real tenants)

1. Remove the `DEMO000/BLUEARM` fallback from every SQL script, and raise an exception when `app.demo_tenant` is empty.
2. Fix `seed-demo-base-config.sql` so it never targets all tenants.
3. The engine checks inside every transaction that `tenant_id` equals the batch tenant, and refuses to run (at Load) when
   `tenants.company_code` is the configured `DEMO_LEADGEN_TENANT_CODE` or `CMS_PUBLIC_TENANT_CODE` [V] `config.go:85-86`.
4. Tests snapshot row counts and checksums of **another** tenant before and after load and remove; they must be identical.
5. Guest and trial tenants never send outbound messages ([U] where `platform/outbound/dispatch.go` [V exists] can check `is_demo`), and no workspace sends outbound messages for sample rows.

---

## 4. Volumes (standard tier)

See `volumes.csv`: about 9,000 documents and about 8,500 JEs over 12 months. POS is detailed for the last 60 days, with
daily summary invoices before that to keep volume sane.

## 5. Verification checklist (must pass in CI)

1. **Coverage**: for each row in `coverage-matrix.csv`, the minimum row count for the listed tables in a loaded tenant (Go test), plus
   Playwright on the list routes asserting that no empty state shows (extend `web/e2e/scripts/run-full-route-smoke.mjs` [V]).
2. **Ledger**: every tie in section 2, to 0.00.
3. **Stock**: balances equal the sum of movements; no negative quantities.
4. **Dates**: no posting date after the Manila anchor; every posting date falls in an existing fiscal period; December is the top revenue month;
   test at a clock set to 23:30 UTC (07:30 Manila).
5. **Statuses and red flags**: every PO status is present; the `red_flags_today_targets` are met.
6. **Money math**: VAT golden values; payroll golden values (table above).
7. **Residue and byte-identical real data**: load then remove leaves **zero** rows tagged with the batch, and the fingerprint of every real row in the
   workspace (including real number counters) equals the pre-load fingerprint, in a fresh workspace **and in a paid-style workspace with real posted data**. No files remain in `sample_batch_files`.
8. **Idempotency**: double load gives one batch; double remove succeeds; a killed load can be retried cleanly.
9. **Link rules**: a real invoice for a sample customer, and a real receipt applied to a sample invoice, are both rejected with `SMP01`; Remove leaves real documents intact.
10. **Isolation**: another tenant is unchanged; Load refuses the lead-gen and CMS tenant.
11. **Determinism**: two loads on the same anchor date produce identical hashes.
12. **Real reports stay clean (differential test)**: in a paid-style workspace R with sample loaded and an identical clone R2 without it, every GET route and export gives identical output in real view: trial balance, P&L, balance sheet, aging, inventory valuation, payroll remittances, VAT workpaper, dashboards.
13. **Statutory and outbound**: exports, remittances and closes in sample view return 409; zero outbound messages for sample rows.
14. **Numbers**: sample documents all use `SMP-`; real OR, SI, PO and DR counters are unchanged and have no gaps.
15. **Permissions and audit**: only owner and admin can load or remove; one audit entry for each action.
16. **Pool and cache isolation**: 2,000 alternating real and sample requests never cross worlds; cached reports are keyed by world.


## 6. Phased plan

The Cursor package (`cursor-handoff/phases/`) uses finer phases: P00 pre-flight, P01 safety, P02 onboarding fixes, P03 engine, P03B central sample guard,
P04 lite, P05 standard, P06 trial, P07 guest, P08 copy, P09 Book hand-offs, P10 final verification. The table below is the
dataset-only view.

| Phase | Ships | Size |
|---|---|---|
| 0b | **Central sample guard (P03B)**: two worlds, policies, link guard, toggle and banner, differential tests | L |
| 0 | Safety fixes (fallback, base config, default password) | S |
| 1 | Engine skeleton: tables, Load and Remove for masters only, residue tests | M |
| 2 | PH dataset lite (3 months) through posting code, with ledger and VAT tests | M |
| 3 | Standard 12 months plus POS, transfers, returns, approvals, payroll and 13th month, plus coverage tests | L |
| 4 | Trial: start empty or with samples; Load and Remove sample data UI with progress | M |
| 5 | Guest demo: pool, captcha, rate limits, anonymous session, cleanup, convert | L |

## 7. Decisions and open items

**Decided by the owner (9 Dec 2026):**
1. The company name stays "Duyan Home & Grocery Trading Corp." (fictional).
2. Retail is the first dataset (`ph_retail`). Pharmacy, restaurant and furniture come later.
3. Guest demo uses Cloudflare Turnstile plus Supabase anonymous sign-in if the project supports it, otherwise a server-issued short-lived guest session (P07 checks first; default stated there).
4. Paid workspaces can load sample data at any time, even with real posted data. This is why the central guard (P03B) exists.
5. The Book a free consultation phase (P09) is built behind a flag that is off by default, with an empty or configurable link. Nothing user-visible ships until the flag and link are set.
6. Taglish reviewers are John and the product owner. Optional for trivial copy changes, required for new or substantive lines (P08).

**Still open (defaults used until you decide):**
1. Real bank names in the default chart of accounts (1031 and 1032): default: leave the product's default chart of accounts untouched (a sample load must never change shared settings), and give the sample bank account records (`fin_bank_accounts`) generic names such as "Sample Bank - Savings".
2. Guest pool size and hourly cap: default 5 ready retail workspaces and 60 claims per hour.
3. Which of the confirm-first items fail on the real repo (database role can switch, pooler, number generation, day-1 lock). Each has a stated fallback.
