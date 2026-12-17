## ADDED Requirements

### Requirement: Voice ASR payload uses a Data URI
The system SHALL send `input_audio.data` as `data:<audio-mime>;base64,<payload>` and SHALL NOT include a `format` field.

### Requirement: Voice duration from browser containers
The system SHALL measure WebM unknown-size Segment/Cluster and fragmented MP4 (`mehd` / `trun`) duration. A 0 s result SHALL be treated as unreadable (not rounded to 1 s).

### Requirement: Unreadable duration fail-safe
When duration is unreadable, the system SHALL reserve 30 s against daily caps before ASR, then record `usage.seconds` (or 30 if missing), never exceeding 30 s billed for that clip.

### Requirement: Client recording size
The client SHALL record at 32 kbps, prefer `audio/webm;codecs=opus` except on Safari/iOS where `audio/mp4` is preferred.
