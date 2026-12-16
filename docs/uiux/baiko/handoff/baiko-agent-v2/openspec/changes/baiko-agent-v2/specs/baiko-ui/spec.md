# Spec delta: baiko-ui

## ADDED Requirements

### Requirement: Navigation unchanged
#### Scenario: Protected files
- **WHEN** the change is complete
- **THEN** no file under `web/src/shell/**`, `web/src/App.tsx`, `web/src/routes/**` or global CSS has changed

### Requirement: Live steps and transparent drafts
#### Scenario: Streaming
- **WHEN** a question runs tools
- **THEN** each step shows a plain label and result count as it happens
#### Scenario: Draft card
- **WHEN** a draft is proposed
- **THEN** the card shows what will happen, why, sources, expiry, and Approve/Deny; nothing is saved before Approve

### Requirement: Phone usability
#### Scenario: 390 px
- **WHEN** Baiko is used at 390 px in the installed PWA
- **THEN** composer, attach/camera, history and Approve/Deny are reachable with tap targets ≥44 px
