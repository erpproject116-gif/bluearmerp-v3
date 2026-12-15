# Design — finance JE cost centers (Change A)

## Decisions (locked)

1. **Dept master = HR.** `fin_journal_entry_lines.dept_id` references `hr_departments`. Manual JE UI already uses `/api/v1/hr/departments`. No FK migration; no inv→HR name mapping.
2. **Budgets stay on inv.** `fin_budgets.department_id` → `inv_departments`. Dept P&L vs budget-by-inv-dept are **not** guaranteed to match.
3. **Fill only when HR-backed.** Auto-post sets `dept_id` only from a real HR department id on the source. Otherwise null (today’s poster behavior).
4. **Payroll = expense split.** Aggregate 5210 debit is replaced by one line per distinct `hr_employees.department_id` (null dept group allowed). Liability / employer lines stay aggregated without dept in A.
5. **GL spike.** `GET /finance/reports/general-ledger` (+ export) accept optional `dept_id`, join `hr_departments` for `department_name`.

## Poster contract

- `invoicejournal.Line.DeptID *int64` → insert column `dept_id`.
- `ledger.PostingLine.DeptID *int64` → insert column `dept_id`.
- Call sites that omit DeptID keep NULL; amounts/accounts/status unchanged.
- `invoicejournal` void reverse SELECT includes `dept_id` (and keeps existing party/remarks swap).

## Follow-ons (not this change)

| Change | Scope | Guard |
|--------|--------|--------|
| B | FX rate table; lookup by document date | No settlement gain/loss |
| C | FA methods beyond SL; single book | Multi-book later |
