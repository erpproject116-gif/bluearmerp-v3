# Spec delta: baiko-agent

## ADDED Requirements

### Requirement: Model-chosen tools within the user's allowlist
#### Scenario: Taglish stock question
- **WHEN** a user asks "ilan pa stock ng HP 680 sa Cebu?"
- **THEN** Baiko calls a stock tool scoped to the user's branches and answers in Taglish with sources
#### Scenario: Disallowed tool
- **WHEN** the model requests a tool the user lacks permission for
- **THEN** the server refuses that call and the answer says permission is required

### Requirement: Multi-step with budgets
#### Scenario: Overdue then drafts
- **WHEN** a user asks to list overdue customers and draft follow-ups for the top 3
- **THEN** Baiko returns one list and up to 3 stored drafts, each with reason and evidence, and writes nothing

### Requirement: Clarify when ambiguous
#### Scenario: Two matching customers
- **WHEN** the name matches more than one customer
- **THEN** Baiko asks which one with choice chips

### Requirement: Grounded numbers
#### Scenario: Number not in tool data
- **WHEN** the model's answer contains an amount not present in tool results
- **THEN** the server regenerates once or falls back to the tool table
