# Platform — lite automation triggers

## Requirement

Lite automation SHALL accept triggers `crm.lead.created`, `quotation.created`, and `finance.official_receipt.created`, and SHALL emit those events when the corresponding documents are created successfully.

## Scenario: New lead

- GIVEN a tenant with an active lite rule on `crm.lead.created`
- WHEN a lead is created
- THEN the rule may run and outbound webhooks may receive the event

## Scenario: Unknown trigger still rejected

- GIVEN a rule body with `sales.created`
- WHEN validated
- THEN the API rejects the trigger
