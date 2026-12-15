# Quality — CAPA edit/close

## Requirement

The system SHALL allow updating and closing CAPA records with statuses `open`, `in_review`, and `closed`.

## Scenario: Close CAPA

- GIVEN an existing CAPA with status `open`
- WHEN a user with `quality.capa_write` patches status to `closed`
- THEN the record status is `closed` and `closed_at` is set

## Scenario: Reopen CAPA

- GIVEN a CAPA with status `closed` and `closed_at` set
- WHEN status is patched to `in_review` or `open`
- THEN `closed_at` is cleared

## Scenario: Invalid status

- GIVEN a CAPA patch with status outside `{open, in_review, closed}`
- WHEN the request is processed
- THEN the API returns validation error and does not update the row
