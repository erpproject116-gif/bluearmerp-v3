# Spec — baiko-safety

## Requirement: Baiko permission is checked fresh
Every Baiko route SHALL read `copilot.use` from the database on each request.
- Scenario: revoke. Given a user whose `copilot.use` was just set to deny, when they ask Baiko, then they get 403 at once, with no cache delay.
- Scenario: DB error. Given the permission lookup fails, then the request is denied with a plain message.

## Requirement: No cross-company or cross-branch data
- Scenario: other company id. Given a user of company A asks about a record id from company B, then no data from B is returned.
- Scenario: branch-limited user. Given a user limited to branch A, when any tool runs, then no row or total from branch B is returned; company-only tools reply "not available for your branch".

## Requirement: No action without Approve
- Scenario: zero inserts before Approve, one after.
- Scenario: approve without `copilot.use` write → 403, zero inserts.
- Scenario: legacy body-built draft with legacy approve off → 422, zero inserts.
- Scenario: replay the same draft → 409.

## Requirement: Real tests only
The safety Playwright spec SHALL make real requests. A list-length check is not a test.
