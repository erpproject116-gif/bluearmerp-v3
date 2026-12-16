# Baiko voice input plan: voice messages on phone and desktop

**Status:** agreed by John on 16 Dec 2026 ("Let's go with this and update the main handoff files").
**Today (code @ `880b6731`):** Baiko has no microphone, recording or speech-to-text. Its attachment input accepts documents and images only (pdf, doc, docx, xlsx, xls, csv, txt, md, png, jpg, jpeg, webp). Team chat accepts audio attachments, but that is separate from Baiko.
**Decision:** when voice is built, it follows this file: **voice messages only**, turned into text by Alibaba speech-to-text in Singapore. **No live spoken conversation** and no spoken replies.

## Cost basis
Alibaba international list prices seen Oct-Dec 2026; re-check before building.
| Type | Price | Example |
|---|---|---|
| Short voice message to text (`qwen-audio-3.0-asr-flash` / `qwen3-asr-flash`) | about $0.000035 per second of audio | 15 s clip about $0.0005; 1,000 clips of 15 s about $0.53; 10,000 about $5.25 |
| The Baiko answer after it | normal question cost, unchanged | text enters Baiko like a typed question |
| Live conversation with spoken replies | real-time audio model billed on audio in/out; live voice $0.000710 per second of connection | 5-minute session about $0.21, about 30x a typed question; idle time still counts |

Not verified: which speech models are enabled in John's Singapore workspace, and how well they handle Tagalog and Taglish. Check with a small test using sample recordings and no customer data.

## Rules

### V1. Voice messages only
- Hold-to-talk (or tap to start, tap to stop) button in the Baiko composer. The user speaks, releases, and Baiko answers **in text**.
- No always-on listening, no live conversation, no text-to-speech replies.

### V2. Short clips
- Maximum about 30 seconds per recording.
- Stop automatically after a few seconds of silence, so a forgotten button does not keep recording.
- Reject empty or silent clips without calling Alibaba.

### V3. Show the text before sending
- After transcription, the text appears in the composer, editable. Nothing is sent to Baiko until the user taps Send.
- If transcription fails, show a plain message and keep typing available.

### V4. Audio goes through BluearmERP's own server
- The phone or browser records with `MediaRecorder` and uploads the clip to the BluearmERP API.
- The API calls Alibaba speech-to-text in the Singapore region. The Alibaba key never reaches the browser, and no other provider (including browser speech, which in Chrome sends audio to Google) is used.
- Do not use the browser `SpeechRecognition` API.

### V5. Do not keep the audio
- Delete the recording right after it is turned into text (and on failure).
- Keep only the resulting text, under the same retention rule as chats.
- Never log audio or transcripts with personal data.

### V6. Separate voice limits that stop
- Per-user and per-company daily limit in voice seconds, counted alongside the token budgets in `COST-PLAN.md`.
- If a limit check fails, voice turns off (fail closed) and typing still works.

### V7. Track it
- Record audio seconds, model and estimated cost per voice message, next to token costs.
- Admin usage tab shows voice seconds and cost; alert at 80% of the voice limit.

### V8. Optional per company
- Voice stays **off** per company until an admin turns it on (`voice_enabled` default false).
- Microphone permission is asked only when the user taps the voice button.

## Placement
- Build after the core agent works (after P1 and the cost limits), in the phone phase P4 as task 4.3, only when John says to start it.
- UI stays inside the Baiko page content and the existing side panel (NAV LOCK).

## Acceptance
- A 30-second clip is transcribed and shown for editing; nothing is asked until Send.
- Clips over the limit are cut at the limit; silent clips are not sent to Alibaba.
- No audio file remains on the server after transcription (test).
- With voice off for a company, the voice button is hidden and the endpoint refuses.
- Voice limit reached or limit check failed: voice off, typing works.
- Network trace shows audio going only to BluearmERP, never directly to Alibaba or Google.
