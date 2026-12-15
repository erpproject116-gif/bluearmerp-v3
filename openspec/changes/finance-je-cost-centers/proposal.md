# Finance JE cost centers (Change A)

**Change id:** `finance-je-cost-centers`  
**Owner decisions (15 Dec 2026):** Keep `jel.dept_id` → `hr_departments`; A only this PR; FX (B) and FA methods (C) later with locked guards.

## Why

Manual journal entries can already store a department on each line (`dept_id` → `hr_departments`, migration 230). Auto-post paths omit that column, so cost-center reporting on posted books is empty for payroll and other posters. Budgets stay on `inv_departments`; this change does **not** reconcile the two masters.

## What changes

- Optional `DeptID` on shared poster line shapes (`invoicejournal`, `ledger`); inserts write nullable `dept_id`.
- Void/reversal copies `dept_id` with mirrored lines.
- Payroll accrual splits salary expense (5210) by employee HR department when present.
- General Ledger report can filter by `dept_id` (HR) and shows department name.

## What does NOT change

- NAV / shell / theme / master-switch prefs.
- FX rates, gain/loss, multi-currency.
- FA depreciation methods or books.
- Mapping or migrating `inv_departments` ↔ `hr_departments`.
- Debit/credit/account selection on the null-dept path for SI, inventory GL, FA, manufacturing, etc.

## Done when

- Poster with `DeptID` set persists `dept_id`; without → null; balances unchanged.
- Payroll JE salary lines carry employee department when set.
- GL list/export accept `dept_id` and return `department_name` from `hr_departments`.
- Touched Go packages pass `go test`.
