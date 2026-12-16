# Spec delta: baiko-safety

## ADDED Requirements

### Requirement: Approve uses stored drafts
Approve SHALL accept only a server-stored `draft_id` belonging to the caller's tenant and user, pending and not expired.
#### Scenario: Forged payload
- **WHEN** a client posts a hand-made draft body to approve
- **THEN** the server returns 400 and nothing is written
#### Scenario: Replay
- **WHEN** the same draft is approved twice with the same idempotency key
- **THEN** exactly one record exists and the second call returns the first result
#### Scenario: Expired
- **WHEN** a draft is approved after its `expires_at`
- **THEN** the server returns 410 and the audit outcome is `expired`

### Requirement: Tools respect module permissions and branch scope
#### Scenario: Entity search without permission
- **WHEN** a user without sales read searches @invoice
- **THEN** no sales rows are returned
#### Scenario: Branch-limited stock
- **WHEN** a user limited to Branch A asks for stock of an item held in A and B
- **THEN** only Branch A balances are returned

### Requirement: Session ownership
#### Scenario: Foreign session id
- **WHEN** Ask is called with another user's `session_id`
- **THEN** a new session is created for the caller and the other session is unchanged

### Requirement: Masking before DashScope
#### Scenario: Contacts masked
- **WHEN** masking_level is `contacts`
- **THEN** request bodies to DashScope contain no customer phone numbers, emails or TINs
