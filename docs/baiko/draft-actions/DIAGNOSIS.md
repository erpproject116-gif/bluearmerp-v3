# Baiko: why "create me a quotaion for sm seaside they want to order 5 laptops" made no draft quotation

Date: 17 Dec 2026 (Asia/Manila). Read-only diagnosis. Nothing on John's PC or repo was edited, committed, pushed or deleted.

## Code checked
- John's branch `fix/baiko-gap-fixes-step1`, refreshed today from DESKTOP-AK8MM7U. HEAD is now `4975b0d2` ("fix(baiko): X1 FAB icon plus Baiko label"). The working tree is clean. The branch has moved on since the earlier review (staging-fixes Steps 1–2 commits are in). All files committed, so `git diff 4c550401` captured everything. Snapshot: `snapshot/baiko_quote_snapshot.patch`. Rebuilt copy: `work/`.
- `main` @ `4c550401`. The routing and quotation-draft code is the same on both (no diff in `classifyIntent`, `action_catalog.go` or the quotation draft tool), so the problem exists on main too.
- Reproduced with small throwaway Go tests on the box copy (removed afterwards). No API key, no network, no database. `go build ./...`, `go vet` and `go test ./internal/modules/copilot/...` pass on the copy.

## Short answer
Baiko never treated this as a request to *do* something. Its first step sorts messages by exact English phrases, and "create me a quotation" doesn't match "create quotation" because of the word "me"; the typo "quotaion" makes it worse. So the message went to the **help-guide** path, which only explains how to use screens and can never make a draft. And even the path that does make quotation drafts (only reached by phrases like "create quotation …") just offers to open a blank New Quotation form. It doesn't look up the customer from plain text, doesn't read the items, and sets every quantity to 1.

## Step-by-step trace of the message

### 1. Web sends it to `/copilot/ask`
`web/src/modules/help-assistant/useHelpAssistant.ts:117` — when Baiko is on, every message goes to `/copilot/ask`. `entities` only carries `@[type:id|label]` @-mention chips typed with the @ picker (`entities.go:142`). Plain text like "sm seaside" sends no entities.

### 2. The router sorts by exact phrases, and this one misses
`api/internal/modules/copilot/ask.go:68-116` `classifyIntent`: lower-cases the text and checks `strings.Contains` against fixed phrases. The quotation phrases are `"generate quotation", "create quotation", "new quotation"` (`ask.go:73`). No typo tolerance, no "create **me a** quotation", no "make a quotation", no Taglish ("gawa", "gumawa", "paki-gawa"). If nothing matches an action or an ops phrase, it returns `"docs"` (`ask.go:116`).

Result from the test harness (current branch code):

| Phrase | Mode chosen |
|---|---|
| `create me a quotaion for sm seaside they want to order 5 laptops` (John's) | **docs** (help guides) |
| `create me a quotation for sm seaside they want to order 5 laptops` | **docs** |
| `Create quotation for SM Seaside, 5 laptops` | action |
| `gawa ka ng quotation para sa SM Seaside, 5 laptops` | docs |
| `quote for sm seaside 5 laptops` | docs |
| `make a quote for SM Seaside: 5 laptops` | docs |
| `paki-gawa quotation kay SM Seaside 5 laptops` | docs |

So the typo isn't the only cause: the same sentence spelled correctly also goes to docs.

Then `ask.go:341-352`: `docs` → `askDocs`; only if that answer is "insufficient" does it fall through to `askOps` (where the agent loop lives). `action` → `askAction`. The router switch is at `ask.go:321`.

### 3. The help-guide path answers, so the agent never gets a turn
- `askDocs` searches the help articles (`ask.go:474-476`). Harness result for John's exact text: 3 hits, top score 4.07 — *Customer portal — what customers can see*, *Document attachments — add files while filling the form*, *Cash Payment and accounting after saving a purchase*. None is about quotations (the typo stops "quotation" matching). For the correctly spelled version the top hits are *Quotation → Sales Order → Sales invoice* and *Quotation / RFQ with products not yet in inventory*.
- The help AI is told to answer only from those articles, with steps (`helpassistant/compose.go:56-62`). It has no tools and cannot create drafts.
- `docsInsufficient` (`ask.go:417-442`) says a docs answer is **enough** whenever the help AI returned any text (`ask.go:423`). With unrelated hits scoring above 1.8, the help AI will usually write some answer, so the message never reaches the live-data agent.
- What John likely saw (inferred from code; we don't have his reply text or run record): either steps on how to make a quotation by hand, or an answer built from unrelated guides, or — if the help AI said it couldn't help — a fall-through to the agent / live-data path described in step 5. In every case, no draft card.
- To confirm exactly which happened: look at `copilot_runs` for that message (`mode` = `docs` or `ops`, and `copilot_run_steps` tools), or the saved chat in `copilot_messages`.

### 4. The action path (only for "create quotation …") makes an empty "open form" draft
- `askAction` (`ask.go:605`) picks the tool with `matchActionTool` (`action_catalog.go:439`). Quotation phrases map to `draft_open_document` / `quotation` (`action_catalog.go:474-475`). Anything unmatched falls to quotation too (`action_catalog.go:476-477`).
- `toolDraftOpenDocument` (`action_catalog.go:120-190`) only tags a customer or items from **@-mention entities** (`entitiesFromArgs`, `tools.go:143`, reads only `args["entities"]`). It never searches the database for "sm seaside" or "laptops".
- Tagged items are staged with **qty 1**, whatever the user said (`action_catalog.go:160-173`, "Quantities default to 1"). No price is looked up.
- Harness, correctly worded request with no @-mentions:
  `draft={"type":"open_quotation","summary":"Open Quotation to create/continue — nothing is posted until you save in the form.","payload":{"kind":"quotation","note":"Create quotation for SM Seaside, 5 laptops","ui":"/app/quotation/quotations/new"}}`
  → a card that only opens an empty New Quotation form. Customer and 5 laptops are lost.
- Harness, with @-mentions of customer and item: customer tagged, item line with `"qty":1` and the note "Quantities default to 1". The "5" is still lost.

### 5. Even if the agent loop did get the message, it couldn't build the quotation either
- The agent loop only runs inside `askOps` (`agent_ask.go:52`).
- **Model:** `agent_ask.go:70-74` uses `summaryModel` = the small model **qwen-flash** by default (`cheap_ask.go:52-57`); qwen-plus is used only when `WantsMultiStep` matches words like "draft", "then", "follow up" (`agent/loop.go:205-215`). John's sentence matches none, so it would be qwen-flash. Tool choice is `auto`, thinking off (`agent/loop.go:92-101`).
- **System prompt works against drafting:** the agent prompt (`agent_ask.go:31-37`) starts with `opsSystemPrompt` (`ask.go:676-690`): "You are Baiko summarizing live ERP tool JSON", "Do not free-chat". Nothing tells it to prepare a draft when the user asks to create a document, or to pull customer, items and quantities out of the sentence.
- **Draft tool arguments are ignored:** `draft_generate_quotation` advertises `customer_id` and `customer_label` (`registry.go:193-197`), and `draft_open_document` advertises `partner_id`, `partner_label` (`registry.go:199-202`). Neither takes lines or quantities. But `toolDraftOpenDocument` reads only `entities`, so those arguments are dropped. Harness, agent-style call with `customer_id: 42`, `customer_label: "SM Seaside"` and a line `qty 5`: the draft came back with no partner and no lines — the same empty "Open Quotation" card.
- **Customer search is exact substring only:** `lookup_entities` → `searchEntities` (`entities.go:249`), partners matched with `company_name ilike '%' || $2 || '%'` (`entities.go:390`). "sm seaside" finds "SM Seaside" (case-insensitive), but **not** "SM City Cebu Seaside", because the words aren't next to each other. No word-by-word or typo-tolerant (trigram) matching (based on code search: no `similarity`/`pg_trgm` use found in `entities.go`). If the model passes the whole sentence as `q`, nothing matches.
- **Item "laptop":** item search is also substring on code/name (`entities.go:356`). Several laptops → several matches; there is no rule to ask "Which laptop?" with prices before drafting. `item_price_history` can give the list price (`tools_read_v2.go:429-434`, `sales_price`), but nothing connects it to a draft.
- **Asking back exists but only in the agent path:** `ask_user` (`ask_user.go:11-31`) returns a question and up to 5 text choices, shown as chips (`web/.../baiko/ClarifyChips.tsx`). Choices are plain text, not ids, and the next reply is routed again by `classifyIntent` — a reply like "Laptop A" goes to docs again. Chat history is loaded only by the agent (`agent_ask.go:78`), not by the docs or action paths, so a follow-up answer can lose the thread.
- **Steps:** 4 steps normally, 6 for multi-step (`agent/budget.go`). A draft needs: find customer → find item → price → draft, which is 4 tool rounds plus the answer, so it can hit the step cap and return the "I stopped early…" partial notice (`agent/loop.go`).
- **Errors are swallowed:** if the agent errors or returns empty text, `tryAgentOps` returns false with no log (`agent_ask.go:135`), and `askOps` falls back to keyword tools. For this sentence no keyword matches, so the fallback runs `get_financial_health` (`toolsForQuery`, end of function in `ask.go`) — a finance summary instead of a quotation. Based on code search, no logging of agent failures in `agent_ask.go`/`ask.go`.

### 6. Permissions, branch, approval
- `draft_open_document` has no permission of its own (`registry.go:200`, `Permission: ""`), so any Baiko user can get the card; `draft_generate_quotation` needs `quotation.quotations` (`registry.go:195`).
- On Approve, seeding a quotation form needs `quotation.quotations` write (`actions.go:188-197`); with no partner/lines it just navigates. The seed goes to sessionStorage and the New Quotation form reads it (`web/src/shared/copilotApproveHandoff.ts:8`, `QuotationModal.tsx:193, 472-480`). The form sets the location to the user's active branch (`QuotationModal.tsx` ~`getActiveBranchCurrent()`).
- Partner and item search are company-scoped (`tenant_id = $1`), not branch-scoped (`entities.go:390`). For a new draft this is usually fine, but a branch-limited user could pick a customer outside their branch if customers are branch-bound. Needs checking against how partners/branches are modelled.
- The approval card (`web/.../baiko/DraftCard.tsx`) shows summary, "Why", evidence, Approve and Deny — good base for the fix.

## Root causes (ranked)
1. **Wrong route.** Exact-phrase router sends "create me a quotaion …" (and the correctly spelled "create me a quotation …") to the help-guide path, which cannot make drafts and usually answers, blocking the agent. `ask.go:68-116`, `ask.go:341-346`, `ask.go:423`.
2. **No real quotation draft.** The quotation draft tool is an "open the form" link. It doesn't resolve customer or items from plain text and forces qty 1. `action_catalog.go:120-190`.
3. **Agent can't fill a quotation.** Draft tool schemas don't carry lines, and the arguments they do carry are ignored by the tool. The agent prompt is written for summarising, and drafting runs on qwen-flash. `registry.go:193-202`, `action_catalog.go:125`, `agent_ask.go:31,70`.
4. **Weak name matching.** Substring-only search misses names with words in between ("SM City Cebu Seaside") and typos. `entities.go:356,390`.
5. **No follow-up memory across routes.** Clarifying replies get re-routed by the same brittle router, and only the agent sees history.

## Broader weaknesses in Baiko automations (based on code search)

Draft/write tools that exist (`registry.go`): `draft_recurring_expense`, `import_rfq_pdf`, `run_smart_rfq`, `map_import_dataset`, `propose_serial_lot_import`, `draft_quotation_from_rfq`, `draft_follow_up`, `draft_generate_quotation`, `draft_open_document`, `draft_send_quotation_email`, `draft_send_document_email`. `draft_open_document` covers kinds quotation, sales order, sales invoice, purchase request, RFQ, purchase order, supplier invoice, product bundle, BOM, bulk inventory (`action_catalog.go:29-83`) — all as "open the form" drafts, filled only from @-mentions.

| Common ERP ask | Can Baiko draft it from a chat sentence today? |
|---|---|
| Quotation for a customer with items and qty | No — route misses most wordings; draft is an empty form |
| Quotation from an RFQ PDF | Partly — only with an attachment (Smart RFQ) |
| Sales order / sales invoice | No content — open-form draft only, same @-mention limit |
| Purchase order / purchase request / supplier invoice | No content — open-form draft only |
| New customer or vendor | No draft tool (based on code search) |
| New item | Only via sheet import drafts (based on code search) |
| Stock transfer | No draft tool (based on code search; glossary knows the word "transfer") |
| CRM follow-up | Yes, `draft_follow_up` (the only draft that writes a record after Approve) |
| Recurring expense | Yes, `draft_recurring_expense` |
| Send quotation email | Prepares compose only |

Other weaknesses:
- Intent detection is a fixed English phrase list; typos, inserted words ("create me a", "please make"), "quote", and Taglish all miss.
- The router decides before the AI sees the message, so the model's understanding is never used for draft requests that land in docs.
- Draft tools don't extract slots (customer, items, qty, unit, price, date) from the sentence.
- No ambiguity handling in the action path (no "which customer?", "which laptop?").
- No price rule for drafts (list price, customer price, last price) and no note of where the price came from.
- Agent failures silently fall back to unrelated keyword tools; no log.
- Drafting uses the cheaper model unless special words appear.

How they should be handled (rules):
- Every AI action is a draft card with its reason and evidence; nothing is saved or posted until the user presses Approve, and even then a document draft only opens the prefilled form for the user to save.
- Company and branch scoping on every lookup and draft; module write permission checked when drafting and again on Approve.
- When customer or item is ambiguous, ask one short question with choices and prices ("Which laptop? A ₱…, B ₱…, C ₱…"). Never guess a price silently; show the price source on the card. If there is no price, leave it blank and say so.
- If it can't do something, say so plainly and offer the screen link; never answer with an unrelated finance summary.

## Fix plan

Where it fits: keep the **baiko-staging-fixes** order (Steps 1 → 5) as it is. Do this as a **separate OpenSpec change `baiko-draft-actions`** after Step 3 (QA gate) — or after Step 5 if John wants staging measurement first — because changing routing changes how questions are answered, so the D10 twenty questions should be re-run after it. Don't mix it into the safety commits.

### Phase A — smallest fix so John's exact request works
1. **Intent detection that tolerates real typing** (`ask.go` `classifyIntent`): normalise (lower-case, collapse spaces), fix common typos of document words (quotaion, qoutation, quotaton, quatation → quotation; "quote" counts), allow words between verb and noun ("create me a", "make me", "please prepare"), add verbs (make, prepare, draft, gawa, gumawa, gawan, paki-gawa, gawin). Only treat it as a create request when a create verb and a document word are both present, so "show quotations" stays a read.
2. **Send create requests to a draft flow, not docs.** Either route them to `action`, or better, to the agent with the draft tools (Phase B). For Phase A a deterministic draft flow is enough.
3. **Slot extraction:** pull customer text ("for sm seaside"), item text ("laptops") and quantity ("5", "five", "limang") from the sentence.
4. **Resolve customer** with word-based matching inside the company: all words must appear (order doesn't matter), case-insensitive; if 0 matches, say "I couldn't find customer 'sm seaside'. Did you mean …?" or offer to open New Quotation; if 2+ matches, ask with chips.
5. **Resolve item** the same way; if several laptops match, ask "Which laptop?" with up to 5 choices and list prices.
6. **Quantity and price:** use the quantity from the sentence; price from the item's list price (or the price rule John picks), shown with its source. No price → blank, flagged.
7. **Draft card:** "Quotation for SM Seaside — 5 × Laptop A @ ₱… (list price). Approve to open the prefilled quotation; nothing is saved until you save." Approve opens the New Quotation form prefilled (existing seed path), checks `quotation.quotations` write.

### Phase B — general agent improvements
1. Let the agent decide intent: run create-style requests through the agent loop instead of the help path; keep docs for "how do I…" questions.
2. Give draft tools real arguments: `customer_id`, `lines[{item_id, qty, unit, unit_price}]`, and make the tool use them (today they are dropped). Add server-side checks that ids belong to the company and the user's branch scope.
3. Rewrite the agent instructions for actions: extract slots, look up, ask when unsure, then draft; never claim it saved.
4. Use qwen-plus for draft/create requests; raise steps slightly for drafts if needed.
5. Word-based and typo-tolerant search for customers/items (e.g. trigram), company-scoped.
6. Clarifying choices carry ids; the next reply continues the pending draft; docs/action paths see recent history.
7. Add draft tools for the missing asks only after John picks priorities (customer, item, stock transfer).
8. Log agent failures and fallbacks; record the chosen route in `copilot_runs`.
9. Eval set of action phrases (below) in the Baiko evals, run in CI with a fake model.

## Acceptance test phrases
| # | Phrase | Expected |
|---|---|---|
| 1 | create me a quotaion for sm seaside they want to order 5 laptops | Draft card for SM Seaside, 5 × laptop (or "Which laptop?" with prices if several) |
| 2 | create me a quotation for sm seaside they want to order 5 laptops | Same as #1 |
| 3 | Create quotation for SM Seaside, 5 laptops | Same; qty 5, not 1 |
| 4 | gawa ka ng quotation para sa SM Seaside, 5 laptops | Same |
| 5 | paki-gawa ng qoutation kay sm seaside, limang laptop | Same, qty 5 |
| 6 | make a quote for SM City Cebu Seaside: 5 laptops | Matches the customer even with words in between, or asks if several SM customers |
| 7 | quote for sm seaside 5 laptops | Draft, or asks to confirm it's a new quotation |
| 8 | quotation for sm seasde 5 laptops pls (customer typo) | Suggests close customer names; doesn't pick silently |
| 9 | show quotations for SM Seaside | Read-only list, no draft |
| 10 | how do I create a quotation? | Help steps, no draft |

Pass also requires: no draft saved without Approve; a user without quotation write permission can't seed the form; no data from another company; ambiguous item or customer always asks.

## Not verified
- What Baiko actually replied to John (no access to his chat or staging DB). The route (docs) is proven by the harness; the exact reply text is inferred.
- Whether the real customer is named "SM Seaside" or "SM City Cebu Seaside".
- Live model behaviour (no key used, by design).
