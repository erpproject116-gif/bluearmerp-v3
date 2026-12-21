# CRM Phase 2 — customizable pipelines

## Requirements

- System SHALL store per-tenant pipeline stages for leads and opportunities.
- System SHALL seed every tenant with the previous fixed stage keys as system stages.
- System SHALL reject lead status / opportunity stage values that are not active for the tenant.
- Admins with CRM rules manage permission SHALL rename labels, reorder, and add non-system stages.
- System stages SHALL NOT be deleted; custom unused stages MAY be deactivated.
- Lead convert-to-quotation SHALL continue to set status key `converted`.
- UI boards and selects SHALL display stage labels from the tenant stage list.
