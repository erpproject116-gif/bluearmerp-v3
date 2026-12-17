# Finance — JE cost centers (delta)

## Requirements

### Auto-post may store HR department on journal lines

- WHEN a shared poster inserts `fin_journal_entry_lines` and the line carries an optional HR `dept_id`
- THEN the row SHALL persist that `dept_id` (FK to `hr_departments`) or NULL when omitted
- AND debit, credit, account, and entry status behavior SHALL be unchanged for the null-dept path

### Reversal preserves department

- WHEN a posted journal entry is voided via reverse
- THEN the reversing lines SHALL copy `dept_id` from the original lines

### Payroll salary expense by HR department

- WHEN a payroll accrual JE is posted
- THEN salary expense lines (account 5210) SHALL be split by employee `hr_employees.department_id` when payslips exist
- AND lines for employees with no department SHALL use NULL `dept_id`

### General Ledger department filter

- WHEN `GET /api/v1/finance/reports/general-ledger` (or export) is called with `dept_id`
- THEN only posted lines with that `jel.dept_id` SHALL be returned
- AND each row MAY include `department_name` from `hr_departments`

## Non-requirements (Change A)

- No inv↔HR department mapping or budget reconcile
- No FX / FA methods / multi-book
- SI, inventory GL, FA depreciation, manufacturing posters may continue to leave `dept_id` null
