## ADDED Requirements

### Requirement: Server enforces write permission on every create/update/delete route
Every route listed in PERMISSIONS-INVENTORY.md SHALL require write access on its module permission on the server.

#### Scenario: Read-only user
- **WHEN** a user with read-only access on quotations calls `POST /api/v1/quotation/quotations`
- **THEN** the server returns 403 with a plain reason and creates nothing

#### Scenario: User with write
- **WHEN** a user with write access on quotations creates a quotation
- **THEN** the result is the same as before this change

#### Scenario: Owner
- **WHEN** the company owner creates any document
- **THEN** it is allowed

### Requirement: Branch check for documents with a location
When the company's branch-isolation policy is on, create and edit SHALL reject a location the user is not allowed to use.

#### Scenario: Other branch
- **WHEN** a Cebu-only user creates a sales order for the Main location with isolation on
- **THEN** the server returns 403 and creates nothing

### Requirement: Report before switching
Before a wave is switched on, a report SHALL list roles and users that would lose access, so John can grant roles first.

### Requirement: No new permission codes without approval
The change SHALL use existing permission codes. If a needed code doesn't exist, work stops and John is asked.
