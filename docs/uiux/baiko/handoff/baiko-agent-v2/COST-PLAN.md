# Baiko cost plan: model choice, token use and hard spending limits

**Status:** agreed by John on 16 Dec 2026 ("Let's go with this"). Applies to every phase of `baiko-agent-v2`.
**Checked against:** `main` @ `880b6731`. Prices are Alibaba Cloud Model Studio Singapore list prices seen on 16 Dec 2026; re-check them before launch.

## Why this matters
The biggest cost risk is not the price of one question. It is anything that can keep calling the model without a hard stop:
- the daily token cap **fails open** if its database read errors (`helpassistant/usage.go`), and it is one env value for every company, counted by UTC day, partly estimated (chars/4)
- agent loops and retries can repeat
- background work (live evals, briefings) can run every day

## Prices used (Singapore list)
| Model | Input per 1M tokens | Output per 1M tokens |
|---|---|---|
| `qwen-flash` (today's help/small model) | about $0.05 | about $0.40 |
| `qwen-plus` (today's record/medium model) | $0.40 | $1.20 with thinking off; $4 with thinking on |

## Cost picture
- Default daily cap: 500,000 tokens per company per day (`defaultDailyCap`, env `COPILOT_DAILY_TOKEN_CAP`).
- One company using the whole cap every day on `qwen-plus` (about 80% input, 20% output, thinking off): about $0.28/day, about $8/month. 100 companies all at the cap: about $840/month.
- Agent loop: each step resends instructions, tool list, recent chat and earlier results. Example single answer of 10,000 tokens in + 2,000 out on `qwen-plus`: about $0.006. The same question using the full ~12,000-token budget across several steps: roughly 3 to 6 times that.
- Conclusion: with a working cap the models are cheap; the caps and background jobs are what must be firm.

## Rules

### C1. Skip the model when it isn't needed
- Simple questions ("overdue invoices", "stock of item X") go through the existing keyword path and show the record table directly, with no Qwen call.
- Greetings and off-topic questions get a fixed reply without the model.

### C2. Cheap model first
- `qwen-flash` chooses tools and writes simple answers.
- `qwen-plus` only for multi-step questions or drafting.
- Thinking mode stays **off** by default (on `qwen-plus` it makes output about 3x more expensive).

### C3. Send less on each step
- Send only the tools that fit the question and the user's permissions, not the whole registry.
- Send totals and top rows, not full records (existing `PackTools` trims to about 12,000 bytes).
- Keep the last few turns plus a short rolling summary; cut long file text.

### C4. Reuse repeated work
- Cache common questions and tool results briefly, keyed by company, user and permissions (extend `toolcache.go`; key includes permission version).
- Keep the fixed instructions identical at the start of every request so Alibaba's context cache discount can apply where the model supports it (verify per model).
- Cache answers to repeated help questions.

### C5. Hard limits that stop, not warn
| Limit | Default for v1 | On hit |
|---|---|---|
| Steps per question | 4, up to 6 only for multi-step requests | stop, show partial result with a plain notice |
| Tokens per question | about 12,000 | same |
| Time per question | 25 s per step, 60 s total | same |
| Per user per day | set after staging measurement | plain notice; record tables still work |
| Per company per day and per month, in pesos | set after staging measurement; admin can change | Baiko stops calling the model until reset; record tables still work |
| Retries | at most 1 retry on 429/5xx, no loops | fallback to keyword path |

- **Fail closed:** if a limit check fails, Baiko does not call the model and falls back to plain record tables. This replaces today's fail-open cap.
- Limits are shared across API servers (Postgres counters or the platform limiter), not in memory per process.
- Model calls made by background jobs count toward the same company budgets where they belong to a company; eval spend is tracked separately.

### C6. Small background costs
- Morning briefing is built from database queries; the model writes at most a short summary, or none.
- Evals: CI runs against the fake DashScope on every change. Live Qwen runs a small sample nightly and the full set weekly, each with a token budget.

### C7. Watch the spend
- Every run records model, prompt/completion tokens and estimated cost, by company, user, model and tool (`copilot_runs`, `copilot_run_steps`).
- Admin usage tab shows tokens and ₱ estimate by user, day and tool.
- Alert the company admin at 80% of a limit.
- John sets a spending alert on the Alibaba Cloud account as the last line of defense.

### C8. Measure before setting defaults
- Before launch, run John's 20 real questions on staging and record tokens per question, steps and model.
- Set the default per-question, per-user and per-company limits from those numbers, and record them in `docs/baiko/PREFLIGHT.md`.

## Voice (agreed 16 Dec 2026, see VOICE-PLAN.md)
- Voice messages only, turned into text by Alibaba speech-to-text in Singapore (about $0.000035 per second of audio, international list price). No live spoken conversation or spoken replies.
- Clips limited to about 30 seconds with auto-stop on silence; silent clips are not sent.
- Separate per-user and per-company daily limits in voice seconds, fail closed; voice is off per company until an admin turns it on.
- Voice seconds and cost are recorded and shown on the usage tab with the 80% alert.

## Learning never changes budgets
Self-learning may change glossary, tool descriptions, prompts, help articles, memory items and eval cases. It never changes budgets, limits, model choice rules or safety settings on its own.
