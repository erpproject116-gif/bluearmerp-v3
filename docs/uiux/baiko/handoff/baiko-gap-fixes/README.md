# baiko-gap-fixes — Cursor handoff package

Prepared 16 Dec 2026 (Asia/Manila) for John Ranel, based on the Baiko assessment of BluearmERP `main` @ `4c550401` (PR #215). Planning documents only. The repo was not changed.

## What this is
One plan and one master prompt that (1) fix every gap, weakness and error found in the assessment, and (2) finish all remaining phases of the Baiko agent v2 plan. It's written as an OpenSpec change (`baiko-gap-fixes`) so Cursor can work in small, checkable steps with a stop for your OK after each one.

## Read in this order
| # | File | What it is |
|---|---|---|
| 1 | `README.md` | this index |
| 2 | `PLAN.md` | plain-language plan: order, what each step fixes, stop points, task count |
| 3 | `DECISIONS-NEEDED.md` | your open questions, each with my recommendation (not your decision) |
| 4 | `openspec/changes/baiko-gap-fixes/proposal.md` | why and what changes |
| 5 | `openspec/changes/baiko-gap-fixes/design.md` | key technical choices, planned migrations, risks |
| 6 | `openspec/changes/baiko-gap-fixes/tasks.md` | 81 tasks with checkboxes, files, dependencies and acceptance checks, plus a gap-to-task table (59 gaps) |
| 7 | `openspec/changes/baiko-gap-fixes/specs/` | delta requirements: baiko-safety, baiko-cost, baiko-voice, baiko-mobile, baiko-agent, baiko-learning, baiko-enterprise |
| 8 | `MASTER-CURSOR-PROMPT.md` | the one prompt to paste into Cursor |

## Related packages (give these to Cursor too)
- `../baiko-assessment-2026-12-16/ASSESSMENT.md`: the evidence for each gap
- `../baiko-agent-plan/`: the original plan. Its `COST-PLAN.md` (C1–C8) and `VOICE-PLAN.md` (V1–V8) are agreed by you. `DECISIONS-V1.md` has recommendations you haven't confirmed. The specs, alerts and **mockups** are still the design targets (`mockups/png/05–11` for phone, `01–04` for desktop and admin).

## How to use it with Cursor
1. Open the repo in Cursor and give it this folder and `baiko-agent-plan/` (attach them or copy them in; copying into the repo needs your "go").
2. Paste `MASTER-CURSOR-PROMPT.md` in Agent mode.
3. Cursor starts read-only with Step 0 and asks you the questions in `DECISIONS-NEEDED.md`.
4. At each STOP, read its report, then say "go" for the next step and OK each commit yourself.

## Status of decisions
| Item | Status |
|---|---|
| Cost rules C1–C8 | Agreed by you, 16 Dec 2026 |
| Voice rules V1–V8 | Agreed by you, 16 Dec 2026. On 16 Dec, 10:31 PM, you decided voice stays on, and recording starts only when the user presses the mic button (changes V8). Limits still apply |
| Version 1 decisions (masking, retention, endpoint off, admin tabs, start page, locked companies, backend scope) | **Confirmed by you** on 16 Dec 2026, 10:31 PM ("Confirm on 1 decisions", read as the version 1 decisions) |
| Shared FloatingActionDock and SpreadsheetGrid changes | You said on 16 Dec 2026 that the floating buttons and their modals must be mobile responsive and must not break the UI/UX. Check them; don't revert; any fix needs your OK |
| Starting daily and monthly limits | **Confirmed by you** on 16 Dec 2026 (D5) |
| Alert channel, permission rollout, clean-up schedule, legacy approve switch-off | Still recommendations (D6–D9) |
| Production Singapore region, migrations applied | Not checked yet (Step 0) |
| Floating button, PWA shortcut, phone bar | Need your separate OK (X1–X3) |

## Facts checked in the code for this plan (`4c550401`)
- Highest migration: `361_copilot_voice_enabled_default.sql`, with rollbacks named `NNN_name.down.sql`. Next free number: 362.
- `copilot/settings.go` `defaultSettings()` has `VoiceEnabled: true` and `LegacyBodyApproveEnabled: true`. `LoadSettings` uses those defaults when the database read fails or a company has no settings row, and no migration seeds a row for every company.
- `helpassistant/usage.go` `checkDailyCap` returns nil on any database error and uses `time.Now().UTC()`.
- `copilot/access.go` `allowCopilotApprove` ends with `return true`.
- `MaskText` and `FenceUntrusted` (`copilot/mask.go`) have no callers outside tests.
- `copilot/ask.go` `summarizeTools` uses `cfg.MediumModel` (qwen-plus).
- `copilot/voice.go` estimates seconds from bytes (`estimateVoiceSeconds`), with a 3 MiB max and limits applied only when set.
- The purge job is registered under the signed-in router (`main.go` ~L217). The billing job uses `/platform/jobs/...` (~L134).
- `CopilotWorkspacePage.tsx` uses `100vh` (L65) and `setSessionsOpen(true)` (L37).
- The 2 failing web tests were reproduced: 3 broken `/new` links in `BuyingHubSimpleView.tsx` and `DashboardSimpleView.tsx`, and an outdated text check for `CrmNotificationPoller.tsx`.

## Zip
`baiko-gap-fixes-handoff.zip` in this folder holds this whole package (every file except the zip itself), with `baiko-gap-fixes/` at the root.
