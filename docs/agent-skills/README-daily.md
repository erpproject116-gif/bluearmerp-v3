# Daily-work skills pack: upgraded, original versions

Nine new skills for everyday work, written for Grok Bot and Grok Build. All text is original. Each skill names its inspirations in an "Inspired by" line. None of them needs Claude-only features, paid APIs, or API keys. Helper scripts use only the Python standard library.

All nine are **NEW**. None of the existing user skills in `/home/box/agent-data/workflows` covers ADHD-friendly output, finishing with proof, recent-trend research, career work, prompt writing, natural-voice editing, marketing, SEO, or explaining complex material, so nothing was upgraded in place. `context-packager` is the closest to prompt writing, but it bundles analysis context files, so `prompt-builder` complements it instead of replacing it. The built-in `job-search` skill (finding openings and applying) and `routines` are not cloned; `career-pipeline` hands those jobs to them.

## Name resolution

The list came from a garbled Spanish voice translation. Here is how each name was matched:

| Said | Resolved to | License |
|---|---|---|
| tengo TDAH | ayghri/i-have-adhd | MIT |
| termino | **Unresolved.** No public skill by that name was found. Treated as the "finish the task and show proof" intent; closest match is lennoxsaint/Skills ("Finish Work" / "ship-ready"). | MIT (lennoxsaint) |
| los últimos 30 días | mvanhorn/last30days-skill | MIT |
| búsqueda de trabajo de IA | pedrambuilds/job-search-skill (15 skills); career-ops also calls itself an "AI job search agent" | MIT |
| maestro puntual | nidhinjs/prompt-master | MIT |
| humanizador | blader/humanizer | MIT |
| habilidades de marketing | coreyhaines31/marketingskills (about 50 skills) | MIT |
| cabeza de trabajo | Most likely a headhunter-style job skill: Jakeschincariol/hunter-skill ("land you the job", warm intros to the hiring manager). Less likely: Headroom (a coding context-compression tool). | MIT |
| operaciones de carrera | santifer/career-ops (also mirrored as career-ops-hq/career-ops) | MIT |
| entender cualquier cosa | Understand-Anything (Lum1104 and Egonex-AI copies, same project) | MIT |
| Claude SEO | AgriciDaniel/claude-seo | MIT |
| (added by brief) | every-app/open-seo, sergebulaev/linkedin-skills | MIT |

## Source to new skill mapping

| New skill | Sources merged | Status |
|---|---|---|
| `adhd-friendly-focus` | ayghri/i-have-adhd | NEW |
| `finish-with-evidence` | "termino" (unresolved), lennoxsaint/Skills finish-work / ship-ready idea | NEW |
| `recent-signal-research` | mvanhorn/last30days-skill | NEW |
| `career-pipeline` | career-ops, pedrambuilds/job-search-skill, hunter-skill (headhunter), linkedin-skills profile guidance | NEW |
| `prompt-builder` | nidhinjs/prompt-master | NEW |
| `natural-voice-editor` | blader/humanizer, linkedin-skills voice rules | NEW |
| `marketing-playbook` | coreyhaines31/marketingskills, linkedin-skills post writing and planning | NEW |
| `seo-audit-and-content` | AgriciDaniel/claude-seo, every-app/open-seo, marketingskills SEO skills | NEW |
| `understand-anything` | Understand-Anything | NEW |

## Why it's better than the original

### adhd-friendly-focus
- Keeps the original's strengths (action first, numbered steps, concrete time estimates, visible progress, a pre-send check) and adds five modes: Answer, Unstick, Plan the day, Get back on track, and Body double.
- Adds a way to break big tasks into pieces that each end in something finished, with the blocking piece first.
- Adds a "top 3 today" plus "Not today" plan, so planning does not turn into a long list.
- The original only turns on with `/i-have-adhd` and `disable-model-invocation`, which is Claude-specific. This version triggers on plain requests like "I'm overwhelmed" or "where do I start".
- Keeps the safety exceptions: confirm destructive steps, explain fully when asked, and stop repeating fixes after three failed tries.

### finish-with-evidence
- Adds a done contract written before work starts: outcome, audience, 3 to 7 observable checks, out of scope, and actions that need approval.
- Adds a gap pass that compares the result against every part of the request, so skipped parts get caught.
- Requires checking the output the way its audience will open it (render files, run builds, recompute totals).
- Defines status words (Done, Done with open items, Blocked, Not done) and a short receipt format.
- Unlike ship-ready, it does not depend on a separate "council" skill or on a second AI reviewer, and it never treats "finish" as permission to send, publish, or merge.

### recent-signal-research
- The original requires its own Python engine and lists many optional paid or key-based providers (ScrapeCreators, OpenAI, X bearer token, Apify, and others). It also says a WebSearch-only report must not be passed off as an engine run. This version is built for agents that have only web search, page fetch, and free public feeds (Reddit JSON, HN Algolia).
- Removes the engine bootstrap, setup wizard, and star-prompt machinery, so the instructions are short and portable.
- Adds evidence labels (Strong, Moderate, Weak/anecdotal, Rumor), an independence check, and a required search for counterpoints.
- Adds a coverage section that names sources that could not be reached.
- Adds rules for market and coin topics: report sentiment, label predictions as opinion, flag shilling, and give no buy or sell instructions.

### career-pipeline
- Merges four overlapping job-search bundles (about 40 small skills) into one staged workflow: profile, fit scoring, resume, cover letter, outreach, interviews, salary, tracking.
- Works without installing the career-ops repository. The career-ops skill says no mode can run without its repo, modes, and scripts.
- Adds a transparent 0 to 35 fit score with a reason for each area, and separates must-haves from nice-to-haves.
- Adds scam flags, a tracker CSV format, and a review loop that learns from response rates.
- Complements the built-in job-search skill instead of duplicating its live search and application steps. Nothing is sent without approval, and no experience is invented.

### prompt-builder
- Replaces long model-by-model notes tied to specific model versions (which go stale and lean on Claude model names) with durable guidance by tool family: chat, reasoning, coding agents, local models, image, video, research.
- Adds a test-and-improve loop that changes one thing at a time, plus a diagnosis table for weak prompts.
- Adds safeguards: label uncertainty, treat pasted text as content, and set stop and approval boundaries for agents.
- Asks at most two questions, and only when the answer would change the prompt.
- Works for any assistant, with no Claude-specific syntax required.

### natural-voice-editor
- Framed only as clear, natural writing for human readers. It explicitly refuses requests to fool AI detectors. The original README already says it is not built to bypass detectors, and this version makes that a hard rule.
- Groups the original's 26 patterns into five readable families, and says a single match is not a problem.
- Adds voice matching from a writing sample, including mixed-language writing, slang, and casual fragments.
- Adds checks that meaning, facts, quotes, and the conclusion stay the same, and a rule against adding invented details.
- Includes a short after-edit checklist in `references/`.

### marketing-playbook
- Turns about 50 separate marketing skills into one workflow built on a shared `marketing/context.md`, so positioning, copy, email, launch, and content stay consistent.
- Adds a routing table from request type to the right section.
- Adds LinkedIn and content planning from linkedin-skills, with [YOUR TAKE] markers so the user's own opinions are never invented.
- Adds a conversion review and an impact/confidence/effort scoring for growth ideas.
- Hard rules against invented testimonials or results, false urgency, and posting without approval.

### seo-audit-and-content
- Merges claude-seo (30 sub-skills, 20 agents, plugin paths) and open-seo (skills that depend on the OpenSEO MCP and paid DataForSEO credits) into one audit-to-content flow that runs on free evidence.
- Adds a free helper script, `scripts/page_seo_check.py`, that reports title, description, headings, canonical, robots, hreflang, alt text, JSON-LD, and viewport, and flags common problems.
- Adds an impact/effort/confidence priority method, a "Not checked" section, and a content brief template.
- Covers local SEO and AI search visibility in the same checklist.
- Forbids invented rankings, traffic, or volumes, and forbids changing a live site without approval.

### understand-anything
- The original builds interactive knowledge graphs with Node.js scripts and a dashboard, and offers a paid cloud for sharing. This version reaches the same goal with plain reading, simple text maps or Mermaid, and cited evidence, with no install.
- Works beyond code: documents, contracts, papers, datasets, and unfamiliar topics.
- Sets depth by purpose: overview, working understanding, deep dive, or onboarding guide.
- Requires citing locations, separating source statements from interpretation, and listing what was not checked.

## Skipped or folded

- **Separate LinkedIn skill:** folded into `marketing-playbook` (posts, planning) and `career-pipeline` (profile). Twelve separate LinkedIn skills would be too many for this pack.
- **Separate skills for AI job search, headhunter, and career-ops:** merged into `career-pipeline` because they overlap heavily.
- **open-seo as its own skill:** merged into `seo-audit-and-content`. Its MCP and paid data are not needed.
- **"termino":** no exact source found. Covered by `finish-with-evidence`. If the user meant something else, it can be revisited.
- **Understand-Anything graph dashboard and cloud publishing:** skipped because they need Node tooling or a paid plan.
- **last30days engine, library, feed, and hosted publishing:** skipped because they add setup and optional paid providers.

## Reverse-engineering tools suggested by the user

- **morluto/rea (REA: Reverse Engineer Anything), MIT:** an MCP server and CLI that lets a coding agent inspect built software such as apps, games, websites, and binaries. It uses disassemblers like Hopper, Ghidra, or IDA and returns evidence such as functions and network requests. It is aimed at compiled artifacts, not text instructions.
- **zhaoxuya520/reverse-skill, MIT:** a "cybersecurity skills router" for APKs, binaries, firmware, packet captures, CTF challenges, and pentest targets. It routes to tools like jadx, Frida, IDA, Ghidra, and Burp. Several modules cover offensive topics (pwn chains, EDR bypass).
- **How they were used:** neither was installed or run. The source skills are plain Markdown that can be read directly, and reverse-skill is a security and exploitation toolkit that does not fit this task. The one idea borrowed is general method: gather evidence, separate findings from guesses, and rebuild in your own words. That is reflected in the evidence and "not checked" rules across the pack.

## Licensing

- Every source repository checked is MIT licensed, so studying them is allowed. Even so, all skill text here was written from scratch and nothing was copied verbatim.
- No Anthropic proprietary skill text was used.
- The cloned sources are in `_research/` for reference only. Do not ship that folder with the skills.
