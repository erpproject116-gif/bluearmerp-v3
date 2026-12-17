## ADDED Requirements

### Requirement: Phase A types
The engine SHALL support quotation, sales order, sales invoice, purchase order and purchase request, with Approve opening the prefilled form.

### Requirement: Risk-based approve
High-risk types (anything that moves money, posts to the books or changes stock counts) SHALL only ever open a prefilled form, never create or post. CRM follow-up and recurring expense keep today's record-on-Approve behaviour, using the module's own permission.

#### Scenario: Payment
- **WHEN** the user approves a supplier payment draft
- **THEN** the payment voucher form opens prefilled and nothing is saved until the user saves

### Requirement: Approve re-checks
On Approve, the server SHALL re-check: draft owner and company, not expired, stage ready, module on, a fresh write permission for the type, and every record and location still in the company and allowed branches. Each decision SHALL be audited with the approver.

#### Scenario: Permission removed
- **WHEN** the user's write permission was removed after the draft was made
- **THEN** Approve is refused with the reason

### Requirement: Clear refusals
Payroll runs, employee records, POS, delete/post/approve requests and setup/closing tasks SHALL be refused with a reason and a link.

### Requirement: Refusals confirmed by John (17 Dec 2026)
Payroll runs, employee records and POS SHALL be refused for now, with a short reason and a link to the right screen.

### Requirement: Recurring expense permission
The recurring-expense draft SHALL use `finance.recurring_expenses_write`. Before switching, a list of users/roles that would lose access SHALL be given to John.
