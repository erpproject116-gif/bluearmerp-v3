# baiko-mockup-fidelity

## Why
Baiko screens still look like the older plain UI. Mockup fidelity work lived in a stash and never shipped.

## What
- Restore presentation-only Baiko UI under `.baiko-root` (Composer, slip DraftCard, StepList ledger, Sources chips, HistorySheet, BriefingHome, admin panels).
- Keep every existing action (Help & guides, workflow tiles, Open full page, Max/Restore, @-mentions, attachments, privacy gate, pending-draft strip, voice).
- Move caret/skeleton keyframes into `baiko.css` (not global `motion.css`).
- Show draft expiry/permission only when API fields are present (no Go backend change in this branch).

## Out of scope (needs separate OK)
Stop/abort, correction-note API, history delete/outcome, offline queue, Audit tab, release bar, draft-meta Go fields.
