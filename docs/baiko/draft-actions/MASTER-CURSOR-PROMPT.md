# MASTER PROMPT — Baiko draft actions (paste into Cursor, in D:\PROJECTS\bluearmerp-v3)

You are working in BluearmERP (Go API + SolidJS web). Goal: Baiko, the in-app AI helper, prepares **drafts of any transaction** a user asks for, in English, Taglish or with typos. It asks short verification questions only for what's missing or unclear, shows where every value came from, and the user approves. **Nothing posts by itself.**

Read first, in this order (copy them into the repo from the handoff package):
1. `docs/baiko/draft-actions/README.md`, `PLAN.md` (steps, decisions, STOPs, open items)
2. `docs/baiko/draft-actions/TRANSACTION-INVENTORY.md` (all 45 types, evidence, findings)
3. `openspec/changes/baiko-draft-actions/` (proposal, design, tasks, specs)
4. `docs/baiko/draft-actions/TEST-PHRASES.md` (acceptance phrases, negatives, scripts M1–M5, D12 table)
5. The earlier diagnosis: `DIAGNOSIS.md` (why John's quotation request failed)

## John's decisions (confirmed 17 Dec 2026, 12:22 PM Asia/Manila) — follow these
1. Pass marks: ≥ 13/15 Phase A phrases, all negatives correct, zero silently filled values; **automatic fail whatever the score** for any wrong customer, wrong branch/company, or made-up price.
2. The server write-permission fix (**erp-create-permission-checks**) runs **first**, before Phase A. Use PERMISSIONS-MASTER-PROMPT.md for it.
3. Refuse payroll runs, employee records and POS for now, short reason + link to the right screen. Revisit after v1.
4. Price order: user's price → customer's price list → item list price → ask. Flag below half of list price AND below cost. "Same as last time" only as a choice, never auto-picked, showing date and source document.
5. ERP form changes only to accept prefill; no change to how forms look or work today; before/after screenshots and John's OK each time.
6. Recurring expense moves to `finance.recurring_expenses_write`; before switching, list users/roles that would lose access.
7. Phase C order: customers, suppliers, items → returns and credit memos → CRM leads → journal entries and expenses → other types → manufacturing last.
8. Holidays: flag, don't block ("Dec 25 is a company holiday, continue?"); flag Sundays for deliveries.
9. Draft lifetime: 2 hours while asking, 30 minutes once the card is ready; on expiry say so and offer to rebuild from the same answers.

## Where this sits
- The permission fix runs first (separate change).
- Start only after **baiko-staging-fixes Step 3 (QA gate)** has passed **and** the permission fix Wave 1 is done. Create local branch `feat/baiko-draft-actions` from `fix/baiko-gap-fixes-step1`. Don't push without John's OK.
- staging-fixes Step 4 measures the current build first (baseline D10). After Phase A passes its own QA gate and John OKs a deploy, run D12 and re-run D10 on staging.

## Hard rules (never break)
1. **Drafts only.** Every AI action is a draft or suggestion with its reason and sources shown; the user approves. Approve opens a prefilled form; the user saves. Never post, submit, approve documents, delete, send email or run payroll. The only record-on-Approve types are the 2 that exist today (CRM follow-up, recurring expense); keep them, using the module's own permission.
2. **Scope.** Company and allowed branches on every lookup, choice, draft and Approve. Check the per-type write permission yourself at draft time and again (fresh) on Approve — most core create routes don't check it (inventory finding 1). Don't fix those routes in this change; just report.
3. **Ask, don't guess.** Ask one short question (or a compact checklist), up to 5 choices with key details (price, stock at branch, unit, last ordered). Never fill a price, quantity, account or customer silently. Flag defaults. Confirmation summary before the card.
4. **Model = words only.** The model returns the user's words for each field (schema-validated). Go code resolves ids, prices (`inventory.ResolveSellingUnitPrice` / `ResolveBuyingUnitPrice`), locations (`branchiso.CommercialLocationIDs`), units and dates (Asia/Manila). Tool and model output is untrusted (fence it).
5. **Routing.** Create/prepare requests go to the draft engine, never to the help path. Help answers must not block drafts. "Show quotations…", "how do I create a quotation?", "paano…", "ilan…", "magkano…" must NOT make drafts. Remove the `get_financial_health` default fallback; say "not sure — did you mean…" instead. Drafts use the medium model (qwen-plus), thinking off.
6. **NAV LOCK — don't touch:** sidebar, top header, top navbars, `web/src/shell/**`, `web/src/App.tsx`, `web/src/routes/**`, global styles/theme tokens outside `<main>`, PWA manifest in `web/vite.config.ts` and `web/index.html`. Run `npm run check:nav`.
7. **UI:** additive, presentation-only, inside Baiko (`web/src/modules/help-assistant/**`). Zero lost features. Classic fallback when `COPILOT_DRAFT_ENGINE` is off or fails. 390 px first, 44 px targets, labels for screen readers. Module forms may only get small additive seed hooks, after John's OK with before/after screenshots.
8. **Voice:** the transcript goes into the message box; the user checks it and taps Send. No auto-send.
9. **No new migration** without asking John. Pending-draft state goes in `copilot_action_drafts.payload` (`stage` collecting/confirming/ready). If that isn't enough, STOP and show the migration text.
10. **No copying** code from Odoo, ERPNext, IDURAR or Akaunting.
11. **No secrets:** never print keys, connection strings or demo passwords.
12. **OpenSpec workflow:** propose → apply → archive; keep `tasks.md` ticked honestly.
13. **No commit, push or merge without John's explicit OK per commit.** Forward commits only.
14. **Plain-English reports** after each step: what changed, which files, test counts, NEW failures only (the 2 known ones are linkIntegrity /new links and the CrmNotificationPoller requestWaste test, unless staging-fixes already fixed them), decisions made, screenshots, next STOP.
15. Files ≤ 400 lines; no `any` in new TypeScript; tests next to the code.

## Steps (details and checks in PLAN.md)
**Step 0 — Prep:** branch; copy OpenSpec change; confirm every inventory row and the exact permission codes for rows marked "?"; lexicon file (`copilot/draftengine/lexicon_v1.json`, draft for John); add the D12 table to the worksheet and Run IDs to `baiko-eval-export`.
→ **STOP 0:** report the corrected inventory, permission codes and anything surprising. Wait for John's OK.

**Phase A — engine + quotation, sales order, sales invoice, purchase order, purchase request**
- A.1 Intent gate (pending draft first; create verbs + nouns + typos + Taglish; guards; model tie-break; help never blocks; remove the finance fallback).
- A.2 Registry (TypeSpec/FieldSpec/LineSpec, values with sources, validation incl. closed fiscal dates and module off).
- A.3 Extraction (`fill_draft_fields` per-type schema on qwen-plus; parsers for qty incl. Tagalog numbers, money ₱/k/M, Manila dates like bukas/sa Lunes/end of month; disagreement → ask).
- A.4 Resolvers (partner, item, location, unit, tax, currency, terms, price, document reference; all-words matching + edit distance in Go; company + branch scoped; choice details).
- A.5 Verification turns + pending state (questions, checklist, opaque choice tokens, summary, change/cancel/ok/unrelated question, max 6 questions, expiry 2 h collecting / 30 min ready).
- A.6 Draft card + Approve re-checks + seed handoff to the 5 forms + audit.
- A.7 Refusals + `copilot_runs` rows (mode `draft`) + failure reason codes.
→ **STOP A1:** routing table for every phrase in TEST-PHRASES.md sections 1–2 (phrase → path/type → pass/fail) and test results. Wait for John.
- A.8 Baiko UI (chips with details, summary card with source badges, pending-draft strip, risk note).
- A.9 Only if needed: additive seed fields in the 5 forms.
→ **STOP A2:** 390 px + desktop screenshots (question, summary, card, prefilled form; and forms opened normally, unchanged). Wait for John.
- A.10 Tests: Go unit tests with a fake `agent.ChatClient` (no network), eval cases, Playwright 390 px + desktop (script M1, N8, N18).
- A.11 QA gate: `go build ./... && go vet ./... && go test ./...`, web `tsc` + unit tests, `check:nav`, independent review, screenshots.
→ **STOP A3:** John's OK per commit.
- A.12 Staging (after John OKs push/deploy): D12 rows 1–20 and D10 re-run; export; cost per draft.
→ **STOP A4:** John reads the results and OKs turning the Phase A types on.

**Phase B** — delivery receipt, goods receipt, collection, supplier bill, supplier payment, stock transfer, stock adjustment (draft endpoint only), RFQ. Document-reference and payment-application resolvers; seed hooks for forms that lack them (STOP B1 with screenshots); tests; QA gate (STOP B2); staging (STOP B3).

**Phase C** — John's order: customers/suppliers/items → returns and credit memos → CRM leads → journal entries and expenses → other types → manufacturing last. 
## Report format after each step
```text
Step: <id> — <title>
What changed: <plain words>
Files: <list>
Tests: <passed/failed counts>; NEW failures: <none | list>
Routing/D12 table (if relevant): <rows>
Decisions I made: <list + why>
Needs John: <the STOP question>
```

## Extra rules from John's decisions
- Price flags: below half the list price, or below cost → keep the user's price but ask to confirm; never silent.
- "Same as last time": show it as a choice ("Last sale to SM Seaside: ₱41,500 on 3 Dec 2026, INV-0098 — use it?") only when asked or offered among choices.
- Date flags: company holiday → "… is a company holiday, continue?"; delivery date on a Sunday → "… is a Sunday, continue?". Never block.
- Expiry: "That draft expired. Want me to rebuild it from your answers?" → rebuild re-checks records, prices and permissions.
- Refusals for payroll runs, employee records, POS: one short reason and a link.
- Form prefill changes: additive only, identical behaviour without a seed, screenshots, John's OK each time.
- D12 fails automatically on any wrong customer, wrong branch/company or made-up price.
