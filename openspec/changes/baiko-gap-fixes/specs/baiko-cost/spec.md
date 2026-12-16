# baiko-cost — delta (rules C1–C8)

## ADDED Requirements

### Requirement: Limits fail closed
Any token, peso, voice or rate-limit check that errors SHALL block the model or voice call; record tables and typing SHALL keep working with a plain notice.

#### Scenario: Usage table unreachable
- **WHEN** the daily usage read fails
- **THEN** no DashScope request is made and the user sees that Baiko's AI is paused

### Requirement: Manila usage day
Daily usage SHALL be counted by Asia/Manila date for tokens and voice.

### Requirement: Company and user budgets
The system SHALL enforce the company daily token budget (from settings, else the env cap), a per-user daily token limit, and a company monthly peso budget.

#### Scenario: Monthly peso budget reached
- **WHEN** a company's estimated ₱ this month reaches its budget
- **THEN** model calls stop until the next month or an admin raises the budget

### Requirement: Shared rate limit
Rate limits SHALL be counted in Postgres so all API servers share one count.

### Requirement: Cost per run and 80% alert
Each run, step and voice clip SHALL record model, tokens or seconds, and estimated USD and ₱. Company admins SHALL get one in-app alert per period at 80% of any limit.

### Requirement: Cheap model first, thinking off, send less, stable prefix
Tool summaries SHALL use the small model (qwen-flash); qwen-plus only for multi-step or drafting. Thinking SHALL be off where supported. Only relevant permitted tools and top rows SHALL be sent. The fixed instructions SHALL be identical at the start of each request.

### Requirement: Skip the model
Greetings and off-topic messages SHALL get a fixed reply with no model call.

### Requirement: Measured defaults
Default limits SHALL be set from the 20-question staging measurement and recorded in PREFLIGHT after John's OK; until then the provisional numbers John approved apply.
