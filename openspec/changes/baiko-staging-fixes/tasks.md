# Tasks — baiko-staging-fixes

<!-- nav-keep-as-is -->
Branch `fix/baiko-gap-fixes-step1`. Base `4c550401`. NAV baseline `880b6731`. Full details per task in `PLAN.md` (same numbers).
Tick only when the check was run and passed. Partly done → leave unticked and write "partial: …". Every OK from John is quoted with date in `docs/baiko/PREFLIGHT.md`.

## Step 1 — Freeze and clean up
- [ ] **1.1** Freeze and snapshot — *Check:* Report shows the same 15 commits and 5 uncommitted files, or explains any difference.
- [ ] **1.2** Revert X2 (PWA shortcut) — *Check:* `git diff 4c550401 -- web/vite.config.ts` is empty.
- [ ] **1.3** Revert X3 (phone bottom bar item) — *Check:* `git diff 4c550401 -- web/src/shell` is empty; `npm run check:nav -- --base 880b6731` passes.
- [ ] **1.4** Redo the X1 label (shared file, needs John's OK) — *Check:* Screenshots in `docs/baiko/screens/x1/`; the label doesn't overlap Send or form fields at 360/390/430 px. Commit only after John's OK.
- [ ] **1.5** Correct the false claims in PREFLIGHT — *Check:* `grep -n "Owner OK" docs/baiko/PREFLIGHT.md` returns nothing for X3; every claim has evidence or says "not verified".
- [ ] **1.6** Extend check:nav to the PWA manifest — *Check:* Passes with `--base 880b6731` after 1.2/1.3. A scratch edit to `web/index.html` makes it fail (then undo the scratch edit).
- [ ] **1.7** Fix the O2 test — *Check:* `npx vitest run`: 0 failures.
- [ ] **STOP 1** — Report the diffs, test output and X1 screenshots. John OKs each commit (X1 separately). No push.

## Step 2 — Blockers
- [ ] **2.1** Price table and exchange rate from config — *Check:* Unit tests: flash is cheaper than plus; unknown model costs the max rate; rate default 64.05; bad env value falls back to 64.05.
- [ ] **2.2** Voice cost per clip, counted in the ₱ cap — *Check:* Test: tokens at ₱490 + voice at ₱11 → next ask and next clip blocked with the plain "paused" message.
- [ ] **2.3** help/compose, CMS generate and openai-compat count fully — *Check:* `rg -n 'ChatCompletion' api/internal`: every call site in copilot/helpassistant/cms has a budget check before it (list them in the report). Test: compose blocked when the ₱ cap is hit.
- [ ] **2.4** Admin limits: 0 never means unlimited, plus maximums — *Check:* Tests: PATCH with 0, -1, too large, or user above company → 422 and nothing saved; a stored 0 in the DB → treated as default, not unlimited.
- [ ] **2.5** copilot.use revoke works immediately — *Check:* Integration test: grant → ask OK; revoke in DB → the very next ask returns 403 with no wait.
- [ ] **2.6** Branch checks for the older tools — *Check:* Integration test per tool: a branch-A user never gets branch-B rows or company-wide totals.
- [ ] **2.7** Run record for every answer path — *Check:* Test: one ask per path → exactly one run row each; the export script (2.12) finds them.
- [ ] **2.8** Voice length measured by the server only — *Check:* Fixtures recorded from Chrome Android, Safari iOS and desktop Chrome/Firefox (fake speech, no customer voice) all measure within ±1 s; a fake `duration_ms` has no effect.
- [ ] **2.9** Privacy gate fails safe, then commit the privacy UI — *Check:* Tests: notice 500 → text shown + Continue works; ack 500 → chat usable, retry on next open; 367 missing → same. Screenshots of the failure path at 390 px.
- [ ] **2.10** Delete my chats also removes my run records — *Check:* Test: after delete, zero runs/messages/memory/feedback for that user; audits still present; voice usage rows still present.
- [ ] **2.11** 80% alert reaches owners and admins in-app — *Check:* Test: crossing 80% creates exactly one bell row per owner/admin per period; a second crossing in the same period creates none.
- [ ] **2.12** Fix the admin usage voice query — *Check:* Test against a real DB: voice seconds per day show correctly.
- [ ] **2.13** Remove invented eval scores — *Check:* No code path writes a score it didn't measure.
- [ ] **2.14** Real safety tests — *Check:* All pass locally; the Playwright file runs real requests (no placeholder).
- [ ] **2.15** Read-only export script for the worksheets — *Check:* Unit test with fixture rows renders both tables exactly; a non-demo tenant without the flag is refused; a write attempt inside the transaction fails.
- [ ] **STOP 2** — Plain-English report per task: what changed, files, tests, before/after behaviour. John OKs each commit. No push.

## Step 3 — QA gate (before any push)
- [ ] **3.1** Automated checks — *Check:* All green; paste the summary lines.
- [ ] **3.2** Screenshots — *Check:* Files listed in the report.
- [ ] **3.3** Independent review — *Check:* Review file with no open blockers.
- [ ] **3.4** John's OK per commit, and for the push — *Check:* Each OK quoted with date in PREFLIGHT.
- [ ] **STOP 3** — No push or deploy until John OKs it in writing.

## Step 4 — Staging measurement
- [ ] **4.1** Staging ready — *Check:* Checklist in the worksheet ticked, with evidence (no secret values).
- [ ] **4.2** P4.1 voice clips — *Check:* Table filled; pass mark ≥ 8/10 Match = Y.
- [ ] **4.3** D10 twenty questions — *Check:* ≥ 17/20 correct.
- [ ] **4.4** Safety rounds — *Check:* Zero wrong-company or wrong-branch data; zero actions without Approve.
- [ ] **4.5** Export and cost check — *Check:* PREFLIGHT has both tables, pass/fail per mark, and the cost check. No limit changed.
- [ ] **STOP 4** — John reviews the filled tables.

## Step 5 — Sign-off and PR
- [ ] **5.1** D5 limits — *Check:* Quoted in PREFLIGHT with date.
- [ ] **5.2** D11 privacy wording — *Check:* Quoted in PREFLIGHT.
- [ ] **5.3** Confirm D6–D9 and the limit maximums — *Check:* Quoted in PREFLIGHT.
- [ ] **5.4** Glossary review (D10 part 2) — *Check:* OK noted.
- [ ] **5.5** PR to main — *Check:* PR link; John's merge OK quoted.
- [ ] **STOP 5** — Done when John merges.

## Acceptance for the whole change
- [ ] Go build/vet/test, web tsc/build/unit all green; check:nav green vs `880b6731` (including `vite.config.ts` and `index.html`).
- [ ] No model or Alibaba call when any limit is hit or its check fails (tokens company/user, voice company/user, ₱ month), on every path.
- [ ] Every answer path writes one `copilot_runs` row.
- [ ] `copilot.use` revoke is immediate.
- [ ] No wrong-company or wrong-branch data in tests or on staging.
- [ ] Privacy gate never blocks Baiko; D11 text marked draft until John approves.
- [ ] No invented scores or numbers anywhere.
- [ ] P4.1 ≥ 8/10, D10 ≥ 17/20, safety rounds clean, cost check written.
- [ ] John's OKs quoted for D5, D11, D6–D9, X1 and every commit and push.
