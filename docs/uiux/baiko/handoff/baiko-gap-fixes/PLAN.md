# Baiko fix plan: close the gaps, then finish all phases

Prepared 16 Dec 2026 (Asia/Manila), based on the assessment of `main` @ `4c550401` and a fresh check of the code at that commit. This is a plan only. Nothing in the repo has been changed.

## The short version
Baiko is about one third of the way through Phase 0 (safety), plus an early voice feature. The biggest risks right now are money and privacy: voice is on for everyone with no limit, the token limit lets questions through when its check fails, and customer contact details still reach Qwen unmasked. So the order is:

1. **Confirm a few things with you** (Step 0)
2. **Stop the money and privacy risks** (Step 1)
3. **Finish the safety work** (Step 2, the rest of Phase 0)
4. **Make Baiko easy to use on phone** (Step 3)
5. **Make each question cheaper** (Step 4)
6. **Then build the smart agent, the learning loop, the admin screens and the briefing** (Phases 1–4)

Cursor stops after every step, shows you what changed and the test results, and waits for your OK before any commit.

## Where you must say OK (stop points)
| Stop | What you check | What you approve |
|---|---|---|
| STOP 0 | My questions in `DECISIONS-NEEDED.md`, the region check, which migrations are applied | Your answers, then "go" for Step 1 |
| STOP 1 | Voice starts only on the mic press, limits block when they should, masking test passes | Commits for Step 1, "go" for Step 2 |
| STOP 2 | Safety tests (forged, repeated, expired approvals, other branch, other company), clean-up job, corrected task list | Commits for Phase 0 |
| STOP 3 | Phone screenshots at 390 px next to the mockups (best on your Xiaomi 14T) | Commits for phone fixes |
| STOP 4 | Cost per question from your 20 questions | The final limits |
| STOP P1–P4 | Each phase's demo and tests | Commits per phase |

## Step 0 — Confirm first (no changes)
- Your answers on voice default, the two shared-file changes, and the version 1 decisions.
- Production Qwen address is in Singapore (not checked yet).
- Whether migrations 358–361 are already applied.
- Finish the old preflight checks: tool-calling test, crm/finance create functions, Baiko e2e baseline.
- "Before" screenshots of Baiko on phone and desktop.

## Step 1 — Stop the money and privacy risks
| Fix | What it solves |
|---|---|
| Voice stays on, as you decided, but recording starts only when the user presses the mic button. Check nothing starts it automatically | Voice is on for every company; the protection is the button press and the voice limits |
| Settings fall back to safe values if the database read fails | Today a failed read turns voice and the old approve path on |
| Real voice limits per company and per person | Blank limit means unlimited today |
| Server reads the real clip length and refuses anything over 30 seconds or silent | Today it guesses from file size, so long clips can slip through |
| Token limit blocks when its check fails, and counts Manila days | Today it lets questions through and counts UTC days |
| Company daily, per-person daily and monthly peso limits | The company budget is loaded but never checked; no peso limit |
| One shared rate limit for all servers | Today each server counts on its own |
| Masking and "untrusted text" marking applied to everything sent to Qwen, with a test that captures what's sent | The helpers exist but nothing calls them |

## Step 2 — Finish the safety work (Phase 0)
| Fix | What it solves |
|---|---|
| Baiko permission (`copilot.use`) actually checked | Today everyone passes |
| Each approval key belongs to one draft | Today the key is shared company-wide |
| Approve re-checks the company, owner and branch of every record in the draft | Not checked today |
| Branch filtering in every tool, not just stock | Other branches' data could show |
| Tools run only through one checked list | `/tools/run` skips it today |
| Each question writes a run record with model, prompt version and cost | Nothing is recorded today |
| Alert admins at 80% of any limit | No alert today |
| Clean-up job that a schedule can call, including voice usage | It can't run today |
| Old "browser-built" approve path switched off after the tests pass | On by default today |
| Safety tests: forged, repeated and expired approvals, other branch, tampered chat id, masking, nothing saved before Approve | Missing today |
| The nav check script compares against a fixed point | Today it compares main with itself, so it proves nothing |
| Repo `tasks.md` and `PREFLIGHT.md` corrected | They show items as done and decisions as confirmed when they aren't |
| Undo the floating button or SpreadsheetGrid change, **only if you say so** | Shared files changed without a recorded OK |

## Step 3 — Baiko on phone (inside Baiko's own screens only)
- The message box always shows, above the keyboard and the phone's bottom edge.
- Chat first; history opens from a "History" button as a bottom sheet.
- Opening the full page no longer makes history cover the chat in the side panel.
- "Open full page" button in the panel, a handle to swipe it down, and proper screen reader and keyboard behaviour.
- Buttons at least 44 px; Approve and Deny full width and stacked.
- Labels for screen readers; spoken status for "Listening…", errors and new answers.
- Voice stops by itself on silence and shows a 30-second countdown.
- "Take photo" option, bigger starter suggestions by role, and clear offline and error messages.
- Screenshots at 390 px next to the mockups.

## Step 4 — Cheaper questions
- Summaries use qwen-flash instead of qwen-plus; thinking turned off.
- Send only the tools and rows that matter, and keep the fixed instructions the same each time so Alibaba's cache can help.
- "Hi" and "salamat" get a fixed reply with no AI call.
- Run your 20 real questions on staging and set the final limits from the numbers.

## Phases 1–4 (the original plan, in order)
- **Phase 1, smart agent (14 tasks):** tool calling, the agent loop inside the limits, new read tools for sales, debtors, stock, cash flow, bookkeeping and reports, memory, clarifying questions, the Taglish glossary, sources for every number, better draft cards, live steps on screen, page context, and 150+ test questions.
- **Phase 2, learning with review (9 tasks):** thumbs up and down, a weekly review queue, versioned prompts and glossary, "Remember this?" with your confirmation, company-only glossaries, nightly and weekly test runs inside a budget, and a monthly progress report. Learning never changes limits or safety settings.
- **Phase 3, admin, privacy and briefing (4 tasks):** settings and usage tabs with peso costs, a privacy notice and "export or delete my data", a morning briefing built from the database, and read-only anomaly hints.
- **Phase 4, voice and phone finish (4 tasks):** check the Singapore speech models and Taglish accuracy, the full set of voice tests, voice on the usage tab, and a final phone check.
- Phase 5 of the original plan (search with embeddings, scheduled questions) stays "later, only if the tests show we need it".

## Needs your separate OK (shared or locked parts)
- Hide the floating button on the Baiko page and show "Baiko" instead of "?".
- A "Baiko" shortcut on the installed app icon (and maybe photo or PDF sharing into Baiko).
- Baiko in the phone bottom bar or header.
- The app-wide popup change in SpreadsheetGrid.

## Optional, not Baiko
Two web tests that were already failing before Baiko: broken "new" links in two simple views, and an outdated check on the CRM notification poller. It's a small, separate fix.

## Task count
81 tasks: Step 0 (5), Step 1 (9), Step 2 (13), Step 3 (11), Step 4 (6), Phase 1 (14), Phase 2 (9), Phase 3 (4), Phase 4 (4), needs your OK (4), optional (2). Every gap from the assessment is mapped to a task in the table at the end of `openspec/changes/baiko-gap-fixes/tasks.md` (59 gaps).

## Not checked yet
Production region, applied migrations, how the screens look on a real phone, how well the speech model handles Taglish, Alibaba's data terms, the exact setting for turning off thinking on each model, and any cron outside the repo.
