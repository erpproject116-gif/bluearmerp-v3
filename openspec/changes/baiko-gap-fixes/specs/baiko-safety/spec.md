# baiko-safety — delta

## MODIFIED Requirements

### Requirement: Approve only through stored drafts
The system SHALL execute an action only from a stored, pending, unexpired draft owned by the caller's tenant and user, and SHALL refuse browser-built draft bodies once `legacy_body_approve_enabled` is false (the new default).

#### Scenario: Browser-built body refused
- **WHEN** a client posts an action body without `draft_id` and the flag is false
- **THEN** the API returns an error and nothing is written

#### Scenario: Replay
- **WHEN** the same draft is approved twice with the same idempotency key
- **THEN** exactly one write happens and the second call returns the first result

### Requirement: Idempotency per draft
Idempotency keys SHALL be scoped to the draft, not the whole company.

#### Scenario: Same key, different drafts
- **WHEN** two different drafts use the same key
- **THEN** each runs once

### Requirement: Approve re-checks records
On approve, the system SHALL re-check tenant, owner rules and branch scope for every record id in the payload.

#### Scenario: Other branch id
- **WHEN** a branch-limited user approves a draft that references a record in another branch
- **THEN** the API returns 403 and audits outcome `denied_scope`

### Requirement: copilot.use enforced
All copilot routes SHALL require `copilot.use` (read to ask, write to approve); owners and platform superadmins pass.

#### Scenario: No permission
- **WHEN** a user without copilot.use calls ask, tools/run, voice or approve
- **THEN** the API returns 403 with a plain message

### Requirement: Branch scope in every branch tool
Every tool and entity search that returns branch data SHALL apply the same datascope as the screens.

### Requirement: Tools only through the registry
`/copilot/tools/run` and the ask path SHALL call tools only through the registry with its permission and risk checks.

### Requirement: Masking and fencing before Qwen
Every DashScope request SHALL pass one choke point that masks per company `masking_level` and fences untrusted text.

#### Scenario: Captured request
- **WHEN** a fake DashScope server captures requests at level `contacts`
- **THEN** no seeded phone, email, TIN or bank number appears and file text is inside fence markers

#### Scenario: Names level
- **WHEN** level is `names`
- **THEN** seeded customer, supplier and person names are masked too

### Requirement: Safe settings fallback
When settings can't be read, the system SHALL use safe defaults (voice on per John's D1 decision but within the voice limits, legacy approve off, masking contacts) and SHALL NOT cache the error result.

### Requirement: Run records
Every ask SHALL write `copilot_runs` and `copilot_run_steps` with model, prompt version, tokens, latency and masking level; audits SHALL carry model and prompt version.

### Requirement: Retention job reachable
The purge job SHALL be callable by a scheduler with the platform job secret and no user session, SHALL run on a schedule, SHALL include voice usage rows, and SHALL keep approval audits.
