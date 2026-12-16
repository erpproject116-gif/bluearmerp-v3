# Decisions needed from John — baiko-gap-fixes

## John's answers (16 Dec 2026, 10:31 PM Asia/Manila)
Recorded from John's message t639u, word for word: "turn the voice on, but let the end-user push the button to make it work. The modals on floating buttons should be mobile responsive and should not break the UI/UX. Confirm on 1 decisions. Confirm on the monthly and daily limits."

| # | John's answer | How the plan reads it |
|---|---|---|
| D1 Voice default | "turn the voice on, but let the end-user push the button to make it work." | Voice stays **on** for every company. Nothing listens or records until the user presses the mic button. No migration turns voice off. The voice limits (D5) still apply. This changes rule V8 from "off until an admin turns it on" to "on, recording only on the user's button press"; admins can still turn voice off per company later. |
| D2, D3 Floating buttons and modals | "The modals on floating buttons should be mobile responsive and should not break the UI/UX." | Not a revert. Keep the shared changes, and check them on phone: the floating buttons and the modals they open must fit phone screens, stay readable and tappable, and not cover or break other screens. Anything that fails gets fixed with the smallest scoped change and shown to John with before/after screenshots at 390 px. |
| D4 Version 1 decisions | "Confirm on 1 decisions." | Read as confirming the **version 1** decisions as recommended (table below). If John meant something else, he can say so. |
| D5 Starting limits | "Confirm on the monthly and daily limits." | Confirmed: voice 1,800 s per company and 300 s per user per day; 500,000 tokens per company and 100,000 per user per day; ₱500 per company per month. Replaced only after the Step 4 measurement and John's OK. The peso figure was set with a dollar-to-peso rate not yet checked. |

Still open: D6–D13, and the separate OK for X1–X3.


Every "Recommendation" below is **my recommendation, not your decision**. Cursor must not treat any of these as decided until you answer, and it must write your answer (with the date) into `docs/baiko/PREFLIGHT.md`.

Checked against `main` @ `4c550401` on 16 Dec 2026 (Asia/Manila).

## A. Things only you can confirm (Step 0)

**D1. Voice on for every company (PR #215, migration 361).** *Answered: keep voice on, recording only on the user's mic press. The text below is the earlier question.* Did you ask for voice to be on by default?
- If no: turn it back off with a new migration (362) and change the code default. Admins turn it on per company later (rule V8).
- If yes: we keep it on, but real voice limits (D5) must go in first, and we write down that you changed rule V8.
- **Recommendation:** turn it back off. Voice was built before the cost limits, and right now there is no voice limit. Also, companies without a settings row get voice on from the code default, so a migration alone isn't enough; the code default must change too.

**D2. Floating button change (`web/src/shared/FloatingActionDock.tsx`, commit c7ee8b95).** This is the button on every screen. Did you approve this change?
- **Recommendation:** if you didn't ask for it, look at the 390 px screenshots first. Keep it only if it looks right to you. Otherwise undo just that file's change with a new commit.

**D3. Every record popup becomes a full-height bottom sheet on phone (`web/src/shared/SpreadsheetGrid.tsx`, commit f1d0f19c, also raises layer order 60/70 → 70/80).** This affects the whole app, not only Baiko. Did you approve it?
- **Recommendation:** review screenshots of three busy popups (sales order, item, customer) on phone. If you didn't ask for it, undo it with a new commit, and keep any Baiko-only part inside Baiko files.

**D4. Version 1 decisions (from `DECISIONS-V1.md`).** *Confirmed by John, 16 Dec 2026.* `docs/baiko/PREFLIGHT.md` says these were confirmed by "proceed with the implementation". Please confirm or change each one:
| # | Topic | Recommendation |
|---|---|---|
| 4.1 | Masking before Qwen | Hide contact details (phones, emails, TINs, bank numbers); names stay; each company can choose to hide names too |
| 4.2 | How long chats are kept | 180 days; approval records follow normal audit retention |
| 4.3 | OpenAI-style connection for outside apps | Off by default (already off in code) |
| 4.4 | Where admin controls go | Tabs inside the existing Help feedback admin page, no new route |
| 4.5 | Installed app start page | Keep `/app/production` |
| 4.6 | Companies with locked access | Can ask and read, can't approve (already built) |
| 4.7 | Backend and migrations in scope | Yes |

**D5. Starting limits (until we measure your 20 questions).** *Confirmed by John, 16 Dec 2026.* Blank must never mean unlimited.
- **Recommendation (provisional):**
  - Voice: 1,800 seconds (30 min) per company per day, 300 seconds (10 clips of 30 s) per user per day.
  - Tokens: keep 500,000 per company per day (today's default), 100,000 per user per day.
  - Money: ₱500 per company per month for Baiko AI. That's about one company using the full daily cap on qwen-plus every day. It's based on the COST-PLAN prices and a USD-to-peso rate I haven't checked, so please re-check it.
  - We'll replace these with measured numbers after Step 4.

**D6. Who gets the 80% spending alert, and how?**
- **Recommendation:** an in-app notice to company owners and admins, once per day or month, plus a banner on the usage tab. No email or SMS, because Baiko stays in-app only. You still set a spending alert on your Alibaba Cloud account yourself as the last safety net.

**D7. Turning on the Baiko permission (`copilot.use`).** Today the check ends by letting everyone through, because older sign-ins may not carry the new permission.
- **Recommendation:** turn it on now. If Cursor finds that permissions come from the sign-in session, the server reads the permission fresh from the database for Baiko calls, so nobody has to sign in again. If that isn't possible, users see "Please sign in again".

**D8. How the clean-up job runs (deleting chats after 180 days).** Today nothing can call it, because it needs a signed-in user.
- **Recommendation:** move it next to the billing job (`/platform/jobs/...` with the job secret), and run it once a day from inside the API with a database lock so only one server runs it. That way there's no new cloud setup. An ECS scheduled task is the other option.

**D9. When to switch off the old approve path (drafts the browser builds itself).**
- **Recommendation:** right after the new safety tests pass on staging (Step 2). Keep the switch for one release as an emergency fallback.

## B. Things you need to provide

**D10. Your 20 real questions for staging, and a review of the Taglish glossary (≥60 terms).** Needed for Step 4 and Phase 1.

**D11. Someone reads Alibaba's Singapore data terms**, to check whether prompts are stored or used for training. The privacy notice (Phase 3) must match. Recommendation: you or your team, before Phase 3.

**D12. Staging access for Cursor**: the demo sign-in (given to Cursor directly, never printed) to run the e2e tests and take phone screenshots.

## C. Facts to check (not decisions, but Step 0 needs them)
- Production and staging `DASHSCOPE_BASE_URL`: is it the Singapore workspace address? (Unverified.)
- Are migrations 358, 359, 360 and 361 applied in staging and production? (Unverified.)
- Is there any cron outside the repo calling the purge job? (None found in the repo.)

## D. Changes to shared or locked parts (each needs your separate OK)
| # | Change | Recommendation |
|---|---|---|
| X1 | Hide the floating button on `/app/baiko` (it does nothing there and likely covers Send), and show a Baiko icon plus the word "Baiko" instead of "?" | Yes. Small change, big help on phone |
| X2 | "Baiko" shortcut when you long-press the installed app icon, and optionally share photos or PDFs into Baiko (manifest in `web/vite.config.ts`) | Shortcut yes; share target later |
| X3 | Baiko in the phone bottom bar or header (shell) | Not now. Try X1 and X2 first |
| X4 | SpreadsheetGrid app-wide popup change | Covered by D3 |

## E. Optional, not Baiko
**D13. Fix the 2 old failing web tests** (broken `/new` links in two simple views; an outdated text check for the CRM notification poller). These were failing before the Baiko work started.
- **Recommendation:** yes, as a separate small change. The link fix goes in the simple views, not in the locked routes folder.
