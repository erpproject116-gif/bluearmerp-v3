# baiko-mobile — delta (Baiko content only, NAV LOCK)

## ADDED Requirements

### Requirement: Composer always visible on phone
The full page SHALL size to the visible viewport (dvh with vh fallback) and keep the composer at the bottom above the keyboard and clear of the safe area.

#### Scenario: Keyboard open at 390 px
- **WHEN** the user focuses the message box on a 390×844 screen
- **THEN** the box and Send stay visible

### Requirement: Chat first, history in a sheet
On phone, the full page SHALL show the chat first and open history in a bottom sheet; opening the full page SHALL NOT change the panel's history state.

### Requirement: Panel is an accessible dialog
On phone the panel SHALL show "Open full page", a grab handle with swipe-down to close, `role="dialog"`, `aria-modal`, a focus trap, Escape to close and focus return.

### Requirement: Touch targets and text
Interactive controls SHALL be at least 44×44 px; Approve and Deny SHALL be full width and stacked on phone; text SHALL be at least 12 px with 4.5:1 contrast.

### Requirement: Labels and live status
The message box, attach, mic and Send SHALL have accessible names; recording, transcription, errors and new answers SHALL be announced in a polite live region.

### Requirement: Take photo, starter chips, states
Phone SHALL offer a separate "Take photo" option, 4–6 role-based starter chips, and offline, AI paused, off, denied, expired and voice-failed states in plain words.

## Needs John's OK (not part of this spec until approved)
Floating button hide/relabel on /app/baiko, manifest shortcut or share target, Baiko in the shell's phone bar or header, SpreadsheetGrid app-wide change.
