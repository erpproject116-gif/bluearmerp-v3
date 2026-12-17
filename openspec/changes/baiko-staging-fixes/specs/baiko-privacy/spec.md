# Spec — baiko-privacy

## Requirement: The privacy notice never locks Baiko
- Scenario: the notice fails to load → the built-in notice text is shown with "Continue"; Baiko works.
- Scenario: saving "Got it" fails → Baiko works; the save is retried next time.
- Scenario: migration 367 missing → same as above.
- The server SHALL NOT require the acknowledgement.

## Requirement: The D11 wording stays draft
The notice text SHALL be marked draft until John approves it (quoted with date in PREFLIGHT). Main does not get it before that unless John accepts it.

## Requirement: Delete my chats
Deletes the user's sessions, messages, memory, feedback, acks and `copilot_runs` (and steps). Keeps approval audits, and voice usage seconds and cost (no content). The notice tells the user what is kept.

## Requirement: Measurement stores no extra personal content
The export script SHALL only read existing rows of a demo/test company. No new table or column holds voice transcripts.
