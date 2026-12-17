## ADDED Requirements

### Requirement: Create requests reach the draft engine
Baiko SHALL send messages that ask to create or prepare a transaction to the draft engine, including typos, extra words between the verb and the document word, abbreviations and Taglish.

#### Scenario: John's message
- **WHEN** the user sends "create me a quotaion for sm seaside they want to order 5 laptops"
- **THEN** the draft engine handles it as a quotation request, and the help-guide path is not called

#### Scenario: Taglish
- **WHEN** the user sends "gawa ka ng quotation para sa SM Seaside, 5 laptop"
- **THEN** it is handled as a quotation request

### Requirement: Questions and list requests never create drafts
#### Scenario: How-to question
- **WHEN** the user sends "how do I create a quotation?" or "paano gumawa ng PO?"
- **THEN** Baiko answers with help and shows no draft card

#### Scenario: List request
- **WHEN** the user sends "show quotations for SM Seaside"
- **THEN** Baiko shows existing records and no draft card

### Requirement: No unrelated fallback
Baiko SHALL NOT answer with a finance summary when it doesn't understand a request.

#### Scenario: Not understood
- **WHEN** no path fits the message
- **THEN** Baiko says it isn't sure and offers up to 3 suggestions

### Requirement: Order of work
This change SHALL start only after erp-create-permission-checks Wave 1 and baiko-staging-fixes Step 3.
