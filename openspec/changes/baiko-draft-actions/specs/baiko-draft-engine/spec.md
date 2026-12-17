## ADDED Requirements

### Requirement: One registry for all transaction types
Every draftable type SHALL be described by one type spec (fields, lines, defaults, validation, write permission, module, risk, approve mode, form path). Adding a type SHALL NOT need a new router branch.

#### Scenario: Unsupported type
- **WHEN** the user asks for a type that isn't turned on
- **THEN** Baiko says it can't prepare that yet and links the screen

### Requirement: The model extracts words, code resolves records
The model SHALL return only the text the user said for each field. Record ids, prices, accounts and locations SHALL be resolved by server code within the user's company and allowed branches.

#### Scenario: Model returns an id
- **WHEN** model output contains an id or a price the user didn't say
- **THEN** it is ignored and the value is resolved or asked for

### Requirement: Every value carries its source
Each filled value SHALL record where it came from (user said, user picked, record, price list, item list price, last sale on request, company default, active branch, today). Defaults and guesses SHALL be flagged.

### Requirement: Pending draft state survives turns
The engine SHALL keep the pending draft per user and chat session until it's ready, cancelled or expired, without a new table unless John approves one.

#### Scenario: Expired
- **WHEN** the user answers after the pending draft expired
- **THEN** Baiko says it expired and offers to start again
