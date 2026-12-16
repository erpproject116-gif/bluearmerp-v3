# Baiko agent v2 — Cursor handoff package

Prepared 16 Dec 2026 (Asia/Manila) against BluearmERP `main` @ `880b6731`. Read-only review; the repo was not modified.

## What this is
A complete plan to make Baiko a secure, intelligent, self-learning ERP agent inside BluearmERP (in-app only, Qwen via DashScope, approve-first), ready to hand to Cursor.

## Read in this order
| # | File | What it is |
|---|---|---|
| 1 | `README.md` | this index |
| 2 | `REVIEW.md` | evidence-based gap review, 8 areas graded, file/line citations |
| 3 | `PLAN.md` | phases 0-5, target architecture + diagrams, self-learning loop, threats, red-team, decisions, references the user found |
| 4 | `openspec/changes/baiko-agent-v2/` | OpenSpec change: `proposal.md`, `design.md`, `tasks.md` (checkboxes + STOPs), `specs/{baiko-safety,baiko-agent,baiko-learning,baiko-ui}/spec.md` |
| 5 | `specs/ARCHITECTURE.md` | components and request flow |
| 6 | `specs/SECURITY-THREAT-MODEL.md` | 18 threats with today's evidence, mitigation, test |
| 7 | `specs/DATA-MODEL.md` | proposed migrations (SQL) |
| 8 | `specs/API-CONTRACTS.md` | Ask (JSON + SSE events), approve/deny by id, feedback, memory, admin, privacy |
| 9 | `specs/TOOL-CATALOG.md` | existing 20 tools + proposed tools with permissions and branch scope |
| 10 | `specs/SELF-LEARNING-AND-EVALS.md` | feedback → review → evals → versioned release; memory |
| 11 | `specs/FILE-MAP.md` | NEW/MOD/KEEP for every backend, frontend and docs path |
| 12 | `UI-SPEC.md` | each screen, states, accessibility, copy rules |
| 13 | `mockups/` | 11 HTML mockups + `baiko-mockups.css`; PNGs in `mockups/png/` |
| 14 | `COST-PLAN.md` | agreed cost plan: model choice, token savings, hard limits, spend tracking |
| 15 | `VOICE-PLAN.md` | agreed voice plan: voice messages via Alibaba speech-to-text, cost, limits, privacy |
| 16 | `DECISIONS-V1.md` | version 1 decisions with recommendations (not yet confirmed by John); region and open checks |
| 17 | `LEARNING-PLAN.md` | continuous learning for each user and each company's data |
| 18 | `alerts/ALERTS-SIGNALS-REVIEW.md` | how smart alerts, statuses and signals are today |
| 19 | `alerts/ALERTS-POLISH-PLAN.md` | proposal to polish alerts, statuses and signals |
| 20 | `MASTER-CURSOR-PROMPT.md` | the one prompt to paste into Cursor (rules, reading order, phases, stops, verification) |

## Mockups
| File | Screen |
|---|---|
| 01-desktop-chat-streaming | live steps + streaming answer |
| 02-desktop-answer-sources-approval | answer table, sources, approval slip with reason, batch drafts, feedback with correction |
| 03-desktop-admin-settings-usage | company settings + usage (inside Help feedback admin page) |
| 04-desktop-admin-review-queue | weekly review queue + release bar |
| 05-phone-clarify | clarifying question with choices (390 px) |
| 06-phone-approval-card | purchase request draft with big Approve/Deny |
| 07-phone-history-sheet | history bottom sheet |
| 08-phone-attach-camera | attach/camera sheet + photo reading steps |
| 09-phone-feedback-memory | thumbs down reasons + "Remember this?" |
| 10-phone-empty-briefing | home with morning briefing |
| 11-desktop-states | empty, loading, AI down, denied, offline, expired, budget, off, injection |

Grey striped areas = existing shell (unchanged, NAV LOCK). Names and amounts in mockups are made-up samples.

## Suggested place in the repo
`docs/uiux/baiko/handoff/baiko-agent-v2/` (copy at task P0.0, after John's OK). `openspec/changes/baiko-agent-v2/` is copied to the repo's `openspec/changes/`.

## Zip
`baiko-agent-handoff.zip` in this folder contains the whole package.
