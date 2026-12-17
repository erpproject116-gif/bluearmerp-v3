# baiko-voice-asr-fix

## Why
Baiko voice always fails: ASR payload is raw base64 (Alibaba needs a Data URI), browser WebM/fragmented MP4 duration is misread, and 30 s clips can exceed the 512 KiB upload cap.

## What
- Send `input_audio.data` as `data:<mime>;base64,…`; drop `format`; log ASR HTTP/error codes (no secrets/audio/text).
- Fix WebM unknown-size and fragmented MP4 duration; never round 0 s to 1; reserve 30 s when unreadable then use `usage.seconds`.
- Client: 32 kbps bitrate; prefer webm/ogg on non-Safari, mp4 on Safari/iOS.

## Out of scope
Mockup UI fidelity (separate change).
