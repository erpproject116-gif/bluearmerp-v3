# Upgraded Coding Skills Pack (Grok Bot & Grok Build)

Twelve original, tool-agnostic coding skills built by studying, red-teaming, and merging the strongest ideas from popular Claude Code skill repositories—with **zero** dependency on Anthropic plans, Claude-only hooks, slash-command daemons, or paid APIs.

---

## Source-to-Skill Mapping

| Source Repository | License | Mapped New Skill(s) | Status |
|---|---|---|---|
| [forrestchang/andrej-karpathy-skills](https://github.com/forrestchang/andrej-karpathy-skills) | None specified (public repo) | `spec-and-plan-first`, `minimal-surgical-code` | Merged & upgraded |
| [davidwisniewski001/ponytail](https://github.com/davidwisniewski001/ponytail) | MIT | `minimal-surgical-code` | Merged & upgraded |
| [floomhq/agent-scope](https://github.com/floomhq/agent-scope) | MIT | `minimal-surgical-code` | Core pattern folded in (CLI daemon skipped) |
| [obra/superpowers](https://github.com/obra/superpowers) | MIT | `spec-and-plan-first`, `tdd-and-verified-delivery`, `systematic-code-debugging`, `adversarial-code-review`, `skill-authoring-and-eval` | Merged & upgraded |
| [mattpocock/skills](https://github.com/mattpocock/skills) | MIT | `spec-and-plan-first`, `systematic-code-debugging`, `adversarial-code-review`, `codebase-knowledge-map` | Merged & upgraded |
| [garrytan/gstack](https://github.com/garrytan/gstack) | MIT | `spec-and-plan-first`, `tdd-and-verified-delivery`, `adversarial-code-review` | Merged & upgraded |
| [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | MIT | `spec-and-plan-first`, `minimal-surgical-code`, `tdd-and-verified-delivery`, `adversarial-code-review`, `webapp-e2e-verification` | Merged & upgraded |
| [affaan-m/everything-claude-code](https://github.com/affaan-m/everything-claude-code) | MIT | `tdd-and-verified-delivery`, `project-memory-and-handoff`, `codebase-knowledge-map` | Core workflows folded in (harness/hooks skipped) |
| [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) | Apache-2.0 | `project-memory-and-handoff` | Replaced daemon with git-friendly Markdown system |
| [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) | Apache-2.0 | `codebase-knowledge-map` | Replaced heavy CLI/vision stack with zero-dep Python indexer + Markdown map |
| [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill) | MIT | `code-security-audit` | Streamlined & upgraded for standalone repos |
| [anthropics/skills](https://github.com/anthropics/skills) (coding subset: `skill-creator`, `mcp-builder`, `webapp-testing`) | Repo has no root LICENSE (coding skills Apache-2.0; doc skills proprietary—never copied) | `skill-authoring-and-eval`, `mcp-server-engineering`, `webapp-e2e-verification` | Rewritten from scratch & upgraded |
| [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) | Apache-2.0 | `terse-operator-mode` | Rewritten with safety invariants & no hooks |
| [msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents) | MIT | `adversarial-code-review` (engineering lenses only) | Distilled; 100+ roleplay personas skipped |
| [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills) | None specified (index) | `tdd-and-verified-delivery`, `code-security-audit` | Directory index; standout checks folded in |
| [morluto/rea](https://github.com/morluto/rea) | MIT | `systematic-code-debugging` (evidence-with-limits pattern) | Binary/app RE tool—not a Markdown skill analyzer; method borrowed |
| [zhaoxuya520/reverse-skill](https://github.com/zhaoxuya520/reverse-skill) | MIT | `code-security-audit`, `systematic-code-debugging` (scope-before-action & Evidence→Finding→Path) | Cybersecurity/APK/CTF router—not a Markdown skill analyzer; method borrowed |

---

## New Skills & Why Each Is Better Than the Original

### 1. `spec-and-plan-first`
*Consolidates:* Superpowers (brainstorming/plans), Matt Pocock (`grill-me`/`to-spec`), gstack (`/office-hours`), Addy Osmani (`/spec`, `/plan`), Karpathy (Think Before Coding).
**Why it's better than the original:**
- Caps intake interrogation at **5 high-leverage questions with recommended defaults**, eliminating endless back-and-forth loops.
- Requires every plan step to pair **exact target files + an exact verification command** (banning vague "make it work" steps).
- Adds an explicit **skip rule for trivial 1-file fixes** so planning rigor never slows down small changes.
- Works without slash commands or plugin loaders.

### 2. `minimal-surgical-code`
*Consolidates:* Ponytail, Karpathy (Simplicity First / Surgical Changes), Addy Osmani (`/code-simplify`), `agent-scope`.
**Why it's better than the original:**
- Replaces `agent-scope`'s npm daemon and Ponytail's `/ponytail` session commands with a pure, tool-agnostic **declared write-scope contract** checked before editing.
- Enforces **grep-all-callers before editing shared code** and a clear **7-rung "least code" ladder**.
- Explicitly protects trust-boundary validation, error handling, security, accessibility, and tests from being cut to save lines.
- Ends every task with a 1–2 line **Scope & Risk Note** disclosing anything skipped or untested.

### 3. `tdd-and-verified-delivery`
*Consolidates:* Superpowers (TDD, verification-before-completion, branch-finish), Addy Osmani (`/build`, `/test`, `/ship`), ECC TDD, gstack (`/gstack-ship`).
**Why it's better than the original:**
- Adds a pragmatic **characterization-test exception** for legacy code and UI spikes instead of rigid dogma.
- Enforces a **Zero-Trust Verification Gate**: no stale test runs from before the last edit, no "should pass" claims, exact commands and counts reported.
- Bundles a **Ship Checklist** (line-by-line diff audit, secret scan, doc sync, 1-line rollback plan) without tying to GitHub-only CLI plugins.

### 4. `systematic-code-debugging`
*Consolidates:* Superpowers (systematic-debugging), Matt Pocock (triage), REA (evidence-with-limits), `reverse-skill` (Evidence→Finding→Path).
**Why it's better than the original:**
- Enforces a **hard 3-hypothesis budget** so agents stop shotgun-patching and escalate with ruled-out evidence instead of spinning.
- Bans edits until reproduction and backward call-chain tracing prove the root cause.
- Explicitly distinguishes deterministic bugs from flaky/timing bugs (banning `sleep()` inflation in favor of condition-based waits + repeated stress runs).
- Requires **evidence-with-limits reporting** (citing exact `file:line` and explicitly naming untested paths).

### 5. `adversarial-code-review`
*Consolidates:* gstack (`/review`), Superpowers (requesting + receiving review), Addy Osmani (`/review`), Matt Pocock (architecture deepening), Agency-Agents (engineering lenses).
**Why it's better than the original:**
- Replaces 100+ bloated roleplay personas with **5 sharp engineering review lenses** (correctness, concurrency/data integrity, security, performance, architecture).
- Separates **Blockers (provable bugs with failure scenarios)** from **Design Choices (ask, don't silently rewrite)** and caps nits at 3.
- Unifies conducting a review AND receiving review feedback (requiring verification before agreeing, preventing sycophantic regressions).

### 6. `code-security-audit` (+ `references/owasp-sink-checklist.md`)
*Consolidates:* Cloudflare `security-audit-skill`, `reverse-skill` (scope-before-action & Evidence→Finding→Path), Composio security checks.
**Why it's better than the original:**
- Distills Cloudflare's 40 KB multi-agent CI harness into a crisp, standalone **4-phase workflow** that runs on any repo with zero paid tools or sandbox infrastructure.
- Enforces **Require a Boundary and a Result** + full `Untrusted Source → Sink` proof, eliminating noisy false-positive static-analysis dumps.
- Separates **Priority (severity)** from **Certainty** and includes a dedicated `references/owasp-sink-checklist.md` covering AuthN/AuthZ, injection, SSRF, crypto/webhooks, and business logic.

### 7. `codebase-knowledge-map` (+ `scripts/map_repo.py`)
*Consolidates:* Graphify, Matt Pocock (architecture scan), ECC context management.
**Why it's better than the original:**
- Requires **zero external installs, paid vision APIs, or vector DBs**—ships a self-contained Python 3 stdlib indexer (`scripts/map_repo.py`) that extracts language stats, largest files, and inbound import hubs in seconds.
- Produces a token-disciplined `CODEBASE_MAP.md` (<200 lines) with explicit `[verified]` vs `[inferred]` confidence tags and git-SHA-based incremental updates.

### 8. `project-memory-and-handoff`
*Consolidates:* `claude-mem`, ECC cross-harness project vault.
**Why it's better than the original:**
- Replaces background worker daemons, SQLite/vector DBs, and Claude hooks with 4 plain, git-friendly Markdown files (`.agent-memory/STATE.md`, `DECISIONS.md`, `KNOWN_ISSUES.md`, `HANDOFF.md`).
- Enforces **strict line budgets** (<= 60 lines for `STATE.md`, <= 80 lines for `HANDOFF.md`) so memory never rots into an unreadable diary.
- Adds a **git-SHA staleness check** at session start and explicit **"Do Not Repeat" ruled-out dead ends** in every handoff.

### 9. `webapp-e2e-verification`
*Consolidates:* Anthropic `webapp-testing`, Addy Osmani (`/webperf`, `/a11y`).
**Why it's better than the original:**
- Upgrades Anthropic's basic 3.8 KB Playwright note into a complete **Boot → Recon → Interaction → Assertion** loop.
- Fails builds automatically on **any uncaught console error, page error, or unexpected 4xx/5xx network response** (even if the UI "looks fine").
- Adds **desktop + mobile viewport overflow checks**, **keyboard & semantic accessibility smoke checks**, accessible locators, and guaranteed server teardown.

### 10. `mcp-server-engineering`
*Consolidates:* Anthropic `mcp-builder`.
**Why it's better than the original:**
- Self-contained production guardrails instead of relying on external doc links: enforces **workflow-oriented tool design** (not 1:1 REST endpoint dumps), strict Zod/Pydantic schemas, **mandatory pagination & output truncation**, and self-correcting error messages.
- Explicitly guards against the #1 MCP bug (**`stdout` logging corrupting `stdio` JSON-RPC framing**) and requires safety annotations (`readOnlyHint`, `destructiveHint`, `idempotentHint`) plus an automated smoke & usability eval.

### 11. `skill-authoring-and-eval`
*Consolidates:* Anthropic `skill-creator`, Superpowers `writing-skills`.
**Why it's better than the original:**
- Cuts 33 KB of Claude.ai/Cowork/`present_files` coupling down to a clean, tool-agnostic recipe for Grok Bot & Grok Build.
- Enforces **frontmatter hygiene** (only `name:` + single-line `Use when ...` description <= 200 chars), **80–250 line progressive disclosure**, and **A/B baseline vs with-skill evaluation** plus **positive & near-miss negative trigger audits**.

### 12. `terse-operator-mode`
*Consolidates:* `JuliusBrussee/caveman`.
**Why it's better than the original:**
- Removes Claude hook dependencies (`/caveman status`) in favor of simple natural-language session toggles.
- Replaces theatrical broken grammar with **clean telegraphic technical density** and adds **4 hard safety invariants** (never drop negations, exact literals/commands, destructive warnings, or unverified-gap disclosures; never apply to external human-facing writing).

---

## Skipped Sources & Reasons

- **`anthropics/skills` document skills (`docx`, `pdf`, `pptx`, `xlsx`):** Skipped — proprietary license (non-copyable), non-coding domain, and already covered by built-in box/library tools.
- **`Panniantong/Agent-Reach` (MIT):** Skipped — Python scraper/CLI wrapper for reading social/content platforms (Xiaohongshu, Bilibili, YouTube, Reddit, X), not a software-engineering skill; Grok Bot already has native web/X tools.
- **`agentscope-ai/agentscope-skills` (Apache-2.0):** Skipped — ecosystem-specific skills tied to Alibaba's AgentScope / QwenPaw framework rather than general coding.
- **`msitarzewski/agency-agents` non-engineering divisions (MIT):** Skipped — 100+ verbose roleplay personas (marketing, sales, whimsy injector, etc.) add token overhead without verifiable engineering checks; only its core engineering review lenses were distilled into `adversarial-code-review`.
- **`ComposioHQ/awesome-claude-skills` (no root license):** Skipped as a standalone skill — it is a curated index and SaaS app-automation marketplace (Composio) rather than an engineering skill; relevant release/security ideas were folded into `tdd-and-verified-delivery` and `code-security-audit`.
- **`affaan-m/everything-claude-code` harness OS & hooks (MIT):** Harness/hook installer skipped because it is coupled to Claude Code/Codex plugin internals; its portable TDD and cross-harness handoff concepts were folded into `tdd-and-verified-delivery` and `project-memory-and-handoff`.
- **`floomhq/agent-scope` CLI daemon (MIT):** Hook daemon skipped; its core declared-file-scope boundary was folded directly into `minimal-surgical-code`.
- **`morluto/rea` (MIT) & `zhaoxuya520/reverse-skill` (MIT):** Evaluated per request. Both target **compiled binary, APK, game, JS-obfuscation, and CTF/pentest reverse engineering** (Hopper, Ghidra, IDA, jadx, Frida, BurpSuite), not Markdown `SKILL.md` analysis. Kept out of the general coding pack as standalone skills, while adopting their **evidence-with-limits** and **scope-before-action / Evidence→Finding→Path** rigor in `systematic-code-debugging` and `code-security-audit`.

## Licensing Notes

- All 12 skills in this pack are **100% original text** written from scratch—no source text was copied verbatim.
- Most inspirations use permissive licenses (MIT or Apache-2.0); `forrestchang/andrej-karpathy-skills` and `ComposioHQ/awesome-claude-skills` have no root LICENSE file, and `anthropics/skills` contains proprietary document skills (strictly untouched). Writing entirely original prose avoids any license contamination while crediting inspirations honestly.
