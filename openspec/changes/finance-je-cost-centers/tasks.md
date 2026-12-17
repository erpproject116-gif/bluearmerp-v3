# Tasks — finance JE cost centers (Change A)

- [x] 1. OpenSpec proposal / design / tasks / spec (this folder)
- [x] 2. `invoicejournal.Line.DeptID` + insert; void reverse copies `dept_id`
- [x] 3. `ledger.PostingLine.DeptID` + JournalPoster insert
- [x] 4. Payroll: split 5210 by employee HR `department_id`; insert `dept_id`
- [x] 5. General Ledger SQL: optional `dept_id` filter + `department_name`; UI column + HR dept filter
- [x] 6. Tests for poster/payroll helpers; `go test` on touched packages; `npm run check:nav` if web touched
