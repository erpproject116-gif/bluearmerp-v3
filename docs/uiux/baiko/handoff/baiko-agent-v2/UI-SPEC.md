# UI-SPEC: Baiko agent v2 screens

Look and feel: existing BluearmERP tokens from `web/src/theme.css` (brand `--color-brand-600 #3c50e0` per tenant branding, `--color-stroke #e2e8f0`, `--color-text-primary #1c2434`, `--color-text-secondary #5b6b7c`, panel `#f8fafc`) and the classes already used on `CopilotWorkspacePage.tsx` / `HelpChatThread.tsx` (`border-stroke`, `text-text-secondary`, `bg-brand-600`, rounded-xl cards). Dark mode must work through the same tokens (`theme.css` dark block); no hard-coded colours in components except via tokens. New CSS is scoped under `.baiko-root` in `web/src/modules/help-assistant/baiko/baiko.css`.

**NAV LOCK:** the sidebar, header, shell, `App.tsx`, routes and global styles are not touched. All screens below live inside `<main>`: the Baiko page (`/app/baiko`), the existing Baiko side panel, and the existing Help feedback admin page (`/app/user-management/help-feedback`). The grey striped areas in the mockups mark the unchanged shell.

Mockups: `mockups/*.html` (open in a browser) and `mockups/png/*.png` (desktop 1440 px, phone 390 px @2x).

## Design ideas that make it BluearmERP, not a generic chatbot
- **Work log, not spinner.** Steps read like a ledger: plain label, result count, time. The user sees what Baiko checked.
- **Drafts look like ERP slips.** Dashed tear line, document kind in small caps, draft number, expiry pill, key/value block, and a "Why" panel with a brand-colour rule. It reads like a document waiting for a signature.
- **Record numbers as sources.** Mono chips (`SI-10482`) that open the record; sources sit in a footer band on every answer.
- **Money** always `₱1,234.50` with tabular numbers.
- **Taglish-first copy**: Baiko answers in the user's language; UI labels stay English (app standard) with Taglish placeholders ("Magtanong kay Baiko…").

## Screens

### 1. Chat with streaming steps (`01-desktop-chat-streaming`, `05-phone-clarify`)
- Header row: chat title (from first question) + status pill "Qwen · Singapore · masked" (shows masking level; tooltip explains).
- User bubble right (brand fill). Baiko card left with header "Working on it · n of m steps · elapsed".
- Step list (`aria-live="polite"`): states done (green ring), running (brand ring), denied (red ring), waiting (grey). Each step: label, result, time.
- Answer text streams under the steps with a caret. Stop button replaces Send while running.
- Composer: attach, camera, input with @-mentions, send/stop; context chips below ("On screen: Dashboard", "Masked: customer contacts").

### 2. Answer with sources and reasons (`02-desktop-answer-sources-approval`)
- Short answer, then a compact table when there are 3+ rows, record chips inline.
- Sources footer: report/source with "as of" time, record chips, "+n more".
- Feedback row under each answer (see 7).

### 3. Approval card (`02`, `06-phone-approval-card`)
- Header: kind ("Follow-up draft", "Purchase request"), "1 of 3 · DR-7F3A", expiry pill (amber under 10 min).
- Body: key facts (customer/item, qty, branch, due, est. cost), **Why** panel (plain reason with numbers), effect note ("Approve creates one CRM follow-up task. No email is sent." / "Approve opens the form filled in. You save it there.").
- Actions desktop: Approve (primary), Edit in module (secondary, opens the form), Deny (ghost). Phone: Deny + Approve full-width 48 px.
- Footer: "Needs: CRM follow-ups · write ✓" or "You need … to approve" (Approve disabled).
- Batch: extra drafts as a checklist below the first card; each has its own Approve.
- After Approve: card collapses to a receipt line "Approved 2:16 PM · Follow-up #8841 · Open".

### 4. Clarifying question (`05-phone-clarify`)
- Step marked "Need your choice"; question in the user's language; up to 5 option buttons with code and price; "Both"/"None of these" when relevant; free text still allowed.
- Note shows branch scope: "Showing branches you can see: Makati, QC."

### 5. History (`desktop column in 01/02`, `07-phone-history-sheet`)
- Desktop: left column (existing layout) grouped Today/Yesterday/Older + "Remembered" items.
- Phone: bottom sheet from the ☰ button, search, swipe-to-delete with confirm, retention note.
- Each entry shows outcome ("3 drafts, 2 approved").

### 6. Attachments and camera (`08-phone-attach-camera`)
- ＋ opens a sheet: Take photo (`<input type="file" accept="image/*" capture="environment">`), Choose photo, Choose file (PDF, Word, Excel, CSV; max 4).
- Chip on the user bubble shows file name and read status (reading / read ✓ / couldn't read).
- Info banner: file text is data only; prices are checked against records.

### 7. Feedback and memory (`09-phone-feedback-memory`, `02`)
- 👍 / 👎 under every answer and draft. 👎 opens reason chips (Wrong numbers, Wrong record/customer, Didn't understand, Too slow, Other) + optional correction + Send.
- Copy: "Your admin reviews this. Baiko doesn't change rules by itself."
- Memory proposal card: "Remember that "utang" means receivables for you?" No / Remember. Saved items listed in the settings sheet with delete.

### 8. Home / morning briefing (`10-phone-empty-briefing`)
- Greeting, one-line promise, briefing card (sales yesterday, overdue, low stock, approvals) with "Review n suggested drafts", quick chips above the composer.

### 9. Admin: settings and usage (`03-desktop-admin-settings-usage`) and review queue (`04-desktop-admin-review-queue`)
- New tabs inside the existing Help feedback page content: Guide feedback (existing), Baiko settings, Usage, Review queue, Audit.
- Settings: company on/off, roles, privacy filter (Off/Contacts/All names), retention, daily budget with ₱ estimate, outside chat tools (OpenAI-compatible) off, morning briefing.
- Usage: KPIs (questions, drafts approved, % helpful), tokens per day bars with budget line, per-user table.
- Review queue: masked question, reason tag, steps/tool, suggested fix, one action button; release bar with checks status.
- Every settings change asks for confirmation and is audited.

## States (`11-desktop-states`)
| State | Behaviour |
|---|---|
| Empty | greeting, 3 example chips, one-time privacy notice with link + OK (logged) |
| Loading | skeleton lines + "Understanding your question…" until first step (target < 1.5 s) |
| Streaming | steps + caret; Stop available |
| AI unavailable | amber banner + raw figures from tools (today's fallback) + Try again |
| Permission denied | step marked red; plain sentence naming the permission to ask for |
| Offline (PWA) | red banner; question kept locally and sent when online (questions only, never approvals) |
| Draft expired / already done | greyed slip + "Prepare again with fresh data"; double Approve shows the first result |
| Budget reached | amber banner; keyword lookups still work |
| Turned off by admin | one sentence, no composer |
| Injection detected | info banner: file instructions treated as data |
| Error | "Something went wrong. Nothing was saved." + Try again + run id for support |

## Voice messages (agreed 16 Dec 2026, see `VOICE-PLAN.md`)
- Hold-to-talk mic button in the composer, shown only when the company has voice on. Label "Hold to talk".
- While recording: timer, "Listening… release to stop", cancel (slide away or tap X). Stops by itself at about 30 s or after silence.
- After recording: the text appears in the composer, editable, with "Send" and "Discard". Nothing is sent before Send.
- States: mic permission denied ("Allow the microphone in your browser, or type your question."), transcription failed ("Couldn't hear that clearly. Try again or type."), voice limit reached ("Voice is paused for today. You can still type.").
- No live conversation screen and no spoken replies.

## Accessibility
- All icon buttons have `aria-label` (Attach, Take photo, Voice, Send, Stop, History, New chat).
- Step list `aria-live="polite"`; streaming text updates announced at sentence ends, not per token.
- Draft card is a `role="group"` with an accessible name ("Draft follow-up for Rivera Builders Supply"); Approve button text includes the kind when read by screen reader ("Approve follow-up").
- Focus: after an answer finishes, focus stays in the composer; after Approve, focus moves to the receipt line.
- Tap targets ≥ 44 px on phone; Approve/Deny 48 px.
- Contrast ≥ 4.5:1 for text (tokens pass in light and dark); status never by colour only (icons + words).
- Keyboard: Enter send, Shift+Enter newline, Esc closes sheets, `Ctrl+Shift+H` panel shortcut kept.
- Respect `prefers-reduced-motion` (no caret blink, no sheet slide).
- Language: answer text gets `lang="fil"` when Baiko answers in Tagalog/Taglish.

## Copy rules
Plain words, short sentences, no jargon ("permission" ok, "RBAC" never). Always say what happens on Approve. Never say "posted" or "sent" unless the module confirmed it.
