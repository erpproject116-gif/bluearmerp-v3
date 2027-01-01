# Agent skills

This repo ships reusable agent skills in `.cursor/skills/<name>/SKILL.md`. Before starting a task, check this list, read the matching SKILL.md (plus any `references/` or `scripts/` it names) and follow it.

## Standing rule: legal, privacy and accessibility

For every project, run `.cursor/skills/legal-trust-launch-readiness/SKILL.md`:
- during project planning and architecture planning (data map, jurisdiction triggers, risk register, privacy-by-design decisions);
- when building any page, form, sign-up, payment, analytics, cookie or third-party embed;
- before every launch or release, as a pre-launch audit (run its scanner and report blockers first);
- on existing live sites, in retrofit mode.
Never invent business details, reviews or legal facts; never claim "fully compliant"; policy pages need lawyer review.

## Skills

- `adhd-friendly-focus`: Use when the user wants short, action-first, low-overwhelm answers or help starting, planning, or finishing a task, or says they have ADHD, feel stuck, or are overwhelmed.
- `adversarial-code-review`: Use when reviewing a diff, pull request, or branch—or responding to review comments—to catch provable bugs, spec drift, and architectural flaws without bikeshedding.
- `agent-video-production`: Use when producing code-driven motion graphics, launch films, explainers, animated charts, or multi-scene videos using free HTML/Playwright/FFmpeg or Remotion toolchains.
- `animated-react-components`: Use when adding curated animated React or Next.js components (kinetic text, ambient backgrounds, tactile cards) with strict restraint, SSR safety, and bundle budgets.
- `career-pipeline`: Use when the user wants help running a job search: profile and positioning, fit scoring, tailored resume and cover letter, outreach drafts, interview and salary prep, and tracking.
- `clean-room-ui-reverse-engineering`: Use when analyzing how a public website, UI pattern, or web interaction works and rebuilding an original, clean-room implementation backed by measured evidence.
- `code-security-audit`: Use when auditing a codebase, API, or pull request for security vulnerabilities so findings are threat-modeled, locally verified, and free of false-positive noise.
- `codebase-knowledge-map`: Use when onboarding to an unfamiliar or large repository to build a compact, reusable architecture and dependency map so future tasks orient fast without re-reading every file.
- `design-engineering-craft`: Use when building or polishing web UI components, micro-interactions, typography, optical alignment, and state transitions to production craft standards.
- `editorial-diagrams`: Use when creating polished technical, architecture, sequence, workflow, ER, or product diagrams as standalone HTML+SVG with light/dark themes, brand styling, and crisp export.
- `ffmpeg-media-cookbook`: Use when writing FFmpeg commands or processing, compressing, trimming, concatenating, normalizing audio, or verifying video/audio files locally.
- `finish-with-evidence`: Use when a task must be carried through to truly done: define done up front, finish every part, verify with real checks, and hand back proof of what works and what is still open.
- `interactive-anatomy-explainers`: Use when building interactive isometric SVG mechanical or cutaway explainers that visualize a system, algorithm, or device as a tactile physical object with live readouts.
- `legal-trust-launch-readiness`: Use when planning, building, launching or retrofitting a website, web app or mobile app that must be legally safer, accessible and trustworthy: policies, consent, cookies, claims, accessibility.
- `marketing-playbook`: Use when the user wants marketing help: positioning, customer research, offers, landing page or ad copy, email sequences, launches, content and LinkedIn posts, social plans, or conversion fixes.
- `mcp-server-engineering`: Use when designing, building, or auditing a Model Context Protocol (MCP) server in TypeScript or Python so tools are workflow-oriented, strictly typed, bounded, and tested.
- `minimal-surgical-code`: Use when writing, editing, or refactoring code to produce the smallest complete diff, stay strictly inside task file boundaries, and eliminate over-engineering.
- `natural-voice-editor`: Use when the user wants a draft edited to read clearly and naturally in their own voice, sound less stiff or generic, or get a plain-language polish without changing meaning.
- `playwright-visual-qa`: Use when testing, auditing, or visually verifying web pages and interactive UI states across mobile, tablet, and desktop viewports using free Playwright tooling.
- `product-demo-stageshow`: Use when building realistic miniature product UI illustrations, marketing hero vignettes, or animated cursor product walkthroughs in HTML/CSS/JS or React.
- `project-memory-and-handoff`: Use when working across multi-session coding tasks or switching between coding agents to maintain lightweight, git-friendly project state, decisions, and cold-start handoffs.
- `prompt-builder`: Use when the user asks to write, fix, improve, or adapt a prompt for a chatbot, coding agent, image or video generator, or local model, or a prompt keeps giving poor results.
- `recent-signal-research`: Use when the user asks what people are saying lately about a topic, product, market, coin, or trend, or wants a recent-sentiment or "last 30 days" briefing from Reddit, X, news, and the web.
- `seo-audit-and-content`: Use when the user wants an SEO audit, keyword or topic research, a content brief, schema markup, local SEO checks, or AI search visibility advice, without paid SEO tools.
- `skill-authoring-and-eval`: Use when creating, upgrading, or auditing a reusable agent skill (SKILL.md) so it triggers accurately, stays concise, works across tools, and measurably improves output quality.
- `spec-and-plan-first`: Use when starting any non-trivial feature, refactor, or architecture change so requirements, constraints, and verifiable steps are locked before writing code.
- `systematic-code-debugging`: Use when diagnosing bugs, crashes, flaky tests, or unexpected runtime behavior so root causes are proven with evidence before applying fixes.
- `tdd-and-verified-delivery`: Use when implementing code changes, bug fixes, or preparing to ship so every change is test-driven, freshly verified after the final edit, and safe to merge.
- `terse-operator-mode`: Use when the user asks for terse, ultra-concise, low-token, or "caveman" technical responses so all filler disappears while every technical fact, command, and safety warning stays intact.
- `understand-anything`: Use when the user wants to understand something complex, such as a codebase, document set, contract, paper, dataset, or unfamiliar topic, and needs a clear explanation, map, or guide.
- `webapp-e2e-verification`: Use when testing or verifying a local web app or frontend build end-to-end with a headless browser to catch runtime errors, broken flows, layout issues, and accessibility defects.
