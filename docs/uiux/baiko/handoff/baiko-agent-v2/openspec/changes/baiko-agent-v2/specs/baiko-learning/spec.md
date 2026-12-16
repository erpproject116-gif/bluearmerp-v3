# Spec delta: baiko-learning

## ADDED Requirements

### Requirement: Feedback on every answer
#### Scenario: Thumbs down with reason
- **WHEN** a user marks an answer wrong with reason "wrong numbers"
- **THEN** the run appears in the admin review queue with its trace

### Requirement: Reviewed releases only
#### Scenario: No silent change
- **WHEN** feedback is received
- **THEN** prompts, glossary, tool descriptions, permissions and safety settings do not change until an admin releases a reviewed version that passes evals

### Requirement: Confirmed memory
#### Scenario: Remember preference
- **WHEN** Baiko proposes "Remember your default branch is Cebu?" and the user taps Remember
- **THEN** a memory item is saved, visible and deletable by that user

### Requirement: Suggested patterns only
#### Scenario: Repeated user habit
- **WHEN** Baiko notices a pattern in a user's own use, such as asking for the Davao branch every morning
- **THEN** it offers "Remember this?" and saves nothing unless the user confirms

### Requirement: Company data coverage
#### Scenario: Cash flow, bookkeeping or BI question
- **WHEN** a user asks about cash flow, bookkeeping health or a BI report
- **THEN** Baiko reads it through a registered read tool that uses the same report code and permission as the screen, scoped to the user's company and branch

### Requirement: Learning stays inside the company
#### Scenario: Another company's learning
- **WHEN** glossary terms, memory items or eval cases are created from one company's use
- **THEN** they are never used for another company, and tenant data is never used to train the model

### Requirement: Monthly progress check
#### Scenario: Monthly review
- **WHEN** a month ends
- **THEN** eval scores, thumbs-down rate, clarifying rate and draft approval rate are compared with earlier months per company, as a report only
