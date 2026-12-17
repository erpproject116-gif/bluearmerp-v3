# baiko-voice — delta (rules V1–V8)

## MODIFIED Requirements

### Requirement: Voice on, recording only on the user's mic press
John decided on 16 Dec 2026: "turn the voice on, but let the end-user push the button to make it work." `voice_enabled` SHALL stay true by default for new and existing companies, and when settings can't be read. Recording SHALL start only when the user presses the mic button, and SHALL never start automatically (page load, panel open, focus, timer or wake word). An admin MAY turn voice off per company. Voice limits always apply.

#### Scenario: No settings row
- **WHEN** a company has no settings row
- **THEN** config reports voice on and the mic is shown, but no microphone access or recording happens until the user presses the mic

#### Scenario: Opening Baiko
- **WHEN** the user opens the Baiko panel or `/app/baiko`
- **THEN** the browser is not asked for the microphone and nothing is recorded

### Requirement: Voice limits always set
Per-company and per-user daily voice-second limits SHALL always apply; empty means the default, never unlimited (V6).

### Requirement: Server-measured length
The server SHALL read the real clip duration and refuse clips over 30 seconds, unreadable clips and silent clips before calling Alibaba (V2).

#### Scenario: 31-second clip
- **WHEN** a 31 s clip is uploaded
- **THEN** the API refuses it and the fake Alibaba server receives no call

### Requirement: Silence stop and countdown
The recorder SHALL stop after a few seconds of silence and show a visible 30-second countdown.

### Requirement: Voice cost tracked
Each clip SHALL record seconds, model and estimated ₱; usage SHALL appear on the admin usage tab with the 80% alert (V7).

### Requirement: Voice tests
Tests SHALL cover limit cut, silent clip, audio not kept after success or failure, voice off, limit reached keeps typing, and no direct browser call to Alibaba or Google.
