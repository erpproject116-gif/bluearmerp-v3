# Design — baiko-draft-actions

## Goal
Baiko turns a plain request ("create me a quotaion for sm seaside they want to order 5 laptops", "ilipat mo yung 10 reams sa Cebu bukas") into a **draft** of the right transaction. It asks only what's missing or unclear, shows where every value came from, and lets the user approve. **Nothing is saved or posted by Baiko.** Approve opens the prefilled ERP form and the user saves it. The only exceptions are the two record types that already save on Approve today: CRM follow-up and recurring expense. They are kept so no feature is lost.

## John's decisions (confirmed 17 Dec 2026, 12:22 PM Asia/Manila)
Pass marks OK + automatic fail for any wrong customer, wrong branch/company or made-up price · server write-permission fix as a separate change first (erp-create-permission-checks) · refuse payroll runs, employee records, POS for now (reason + link) · price order user → customer price list → item list price → ask; flag below half list and below cost; "same as last time" only as a choice with date and source document · form changes only to accept prefill, screenshots + OK · recurring expense on `finance.recurring_expenses_write` after listing who loses access · Phase C order: customers/suppliers/items → returns and credit memos → CRM leads → journal entries and expenses → manufacturing last · holidays flagged not blocked, Sundays flagged for deliveries · draft lifetime 2 h asking / 30 min ready, expiry offers rebuild from the same answers.

## Today (evidence: `baiko-quote-draft-2026-12-17/DIAGNOSIS.md`)
- Exact-phrase router: `copilot/ask.go:68-116`. Help path blocks the agent: `ask.go:341-346, 423`.
- Draft tool = "open the form", filled only from @-mentions, qty forced to 1: `copilot/action_catalog.go:120-190`. Agent draft-tool arguments are ignored (`action_catalog.go:125`, `registry.go:193-202`).
- Summarising prompt on qwen-flash: `agent_ask.go:31-37, 70-74`. Silent failure → finance summary fallback: `agent_ask.go:135`, end of `toolsForQuery` in `ask.go`.
- Substring-only search: `entities.go:356, 390`.

## Shape: one engine, many type specs
New Go package `api/internal/modules/copilot/draftengine` (name can change). Files under 400 lines each. Pipeline per message:

```
message
  → 0. Pending draft for this session?  yes → Turn handler (answer / change / confirm / cancel / unrelated question)
  → 1. Intent gate: is this a request to create/change a transaction?  (lexicon + guards; model only as tie-breaker)
        no  → existing paths (docs / ops / agent), unchanged except: no finance-summary fallback
        yes → 2. Type pick (registry intents; ask if 2 types fit)
  → 3. Extract: qwen-plus fills the type's JSON schema with TEXT SPANS only (customer text, item text, qty, unit, price said, dates said, notes)
        + deterministic parsers cross-check qty / money / Manila dates
  → 4. Resolve: Go resolvers turn text into company records (ids), scoped to company + allowed branches, each value tagged with its source
  → 5. Validate: the type's rules (required fields, qty > 0, dates, balanced JE, from ≠ to location, module on, permission)
  → 6. Verify: missing or ambiguous → ONE short question (or a compact checklist) with up to 5 choices + details; store pending state; stop
  → 7. Confirm: summary of every value + source + flags ("default", "you said", "price list Retail", "guess — check") → user says ok / changes
  → 8. Draft card (summary, reason, sources, risk note) → Approve / Deny
  → 9. Approve: re-check everything → prefill form (seed) or, for the 2 legacy types, create the record → audit
```

### Type registry (one entry per transaction type)
```go
type TypeSpec struct {
    Key, Label        string            // "quotation", "Quotation"
    ModuleCode        string            // for module on/off (same map as platform/middleware/module_enablement.go)
    WritePermission   string            // checked at draft time and on Approve (core routes don't check, see inventory)
    Risk              RiskLevel         // Low | Medium | High
    ApproveMode       ApproveMode       // PrefillForm | OpenScreenOnly | CreateRecord (legacy 2 only)
    SeedKind, UIPath  string            // existing bluearm.docSeed.<kind> handoff; form path
    Intents           IntentSet         // nouns + abbreviations + typos + Taglish, from lexicon file
    Header            []FieldSpec       // customer, location, dates, currency, tax, terms...
    Lines             *LineSpec         // item, qty, unit, price, discount (nil if no lines)
    Validate          func(*Draft) []Problem
}
type FieldSpec struct {
    Name     string
    Kind     FieldKind  // Customer | Supplier | Partner | Item | Location | LocationPair | Account | BankAccount | Employee | Project | DocRef(type) | Date | Money | Qty | Unit | Enum | Text
    Required bool
    Default  DefaultRule // e.g. TodayManila, ActiveBranch, CompanyTax, CompanyCurrency, PaymentTermsDue
    Ask      string      // plain question, e.g. "Which customer?"
}
```
Every resolved value is stored as `{value, label, source, flagged, note}`. Sources: `user_said`, `user_picked`, `record` (looked up), `customer_price_list`, `item_list_price`, `last_sale` (only if the user asked for "same as last time"), `company_default`, `active_branch`, `today`. `flagged=true` for defaults and anything Baiko inferred.

### Intent gate (router)
- Runs **before** `classifyIntent` and the help path. Lexicon in a versioned JSON (like `glossary/taglish_v1.json`) so John can review words:
  - **Create verbs:** create, make, prepare, draft, add, new, record, enter, file, open, issue, book, schedule, bill, invoice (as verb), order, request, pay, receive, transfer, adjust, return, log; Taglish: gawa, gumawa, gawan, gawin, paki-gawa, pagawa, pa-draft, pa-, i-encode, i-record, ilipat, bayaran, singilin, ibalik, i-deliver, mag-file, mag-leave, bagong.
  - **Nouns per type** with abbreviations (SO, PO, PR, DR, GR, OR, PV, JE, RFQ, CM, DM) and typos (edit distance ≤ 2 on words of 6+ letters, ≤ 1 for 4–5 letters: quotaion, qoutation, purchse, recieve, tranfer...).
  - Allows words in between ("create **me a** quotation", "make **an** SO for").
- **Guards (never a draft):** question forms ("how do I", "how to", "paano", "pano", "what is", "ano ang", "?" with no create verb), list/read verbs ("show", "list", "find", "ilan", "magkano", "status of", "nasaan"), and help pages. "Show quotations…" and "how do I create a quotation?" must stay non-draft.
- Unsure (score in the middle) → qwen-plus picks one of: `draft:<type>`, `question`, `help` (small JSON call). Still unsure → ask the user: "Do you want me to prepare a quotation, or show existing ones?"
- **Help never blocks drafts.** If the gate says draft, the help path isn't called.
- Remove the `get_financial_health` default fallback in `toolsForQuery` for all messages. Replace with "I'm not sure what you need — did you mean: …" (3 suggestions). Re-run D10 after this.

### Extraction (model) vs resolution (code)
- The model (`COPILOT_MEDIUM_MODEL`, default qwen-plus, thinking off) is called with ONE tool, `fill_draft_fields`, whose JSON schema is generated from the TypeSpec. It returns **text the user said**, never ids or prices it made up: `{"customer_text":"sm seaside","lines":[{"item_text":"laptops","qty":5,"unit_text":null,"price_said":null}],"date_said":null,...}`.
- Deterministic parsers check the model: numbers ("5", "lima", "limang", "isang dosena" = 12), money ("₱42,000", "42k", "1.2M"), dates in Asia/Manila (today/ngayon, bukas, kahapon, sa Lunes/Martes/…, next week, end of month, "in 30 days", explicit dates). If model and parser disagree → ask.
- Model output is untrusted: fenced, schema-validated, string lengths capped, unknown keys dropped.

### Resolvers (Go, company + branch scoped)
- **Partner (customer / supplier):** candidates from `inv_partners` in the company where ALL words match (any order, case-insensitive, punctuation ignored) — then rank by edit distance and recent activity. Exact single match → use it. 2–5 → ask with details (city/branch, last document date, open balance if the user may read AR). 0 → "I couldn't find …; did you mean …?" (closest 3 by edit distance) + offer a customer draft (Phase C). Never search another company.
- **Item:** same matching on code/name/category; generic words ("laptop", "printer") match category or name. Choices show **price (from the same price rule as the draft), stock at the user's branch, unit**. Never pick between several items silently.
- **Location / branch:** default = user's active branch (`tu.ActiveBranchID`), must be in `branchiso.CommercialLocationIDs`. Two-location types (transfer) need both; "from" must be allowed (`branchiso.CanOperateTransfer`).
- **Price (selling), John's order:** price the user stated → customer's price list → item list price (`inventory.ResolveSellingUnitPrice`, `inventory/price_lists.go:214`) → none: ask "What price per laptop? List price is ₱…". Buying side uses `ResolveBuyingUnitPrice` (`:244`). **Flags (ask to confirm, keep the user's price until answered):** price below half the list price; price below cost (item purchase price unless the company has average cost — open item). **"Same as last time"** is only offered as a choice, never picked automatically, and shows date and source document (e.g. "Last sale to SM Seaside: ₱41,500 on 3 Dec 2026, INV-0098").
- **Unit:** item base unit by default; spoken unit ("box", "ream", "dosena") mapped through unit conversions; unknown → ask.
- **Tax type, currency, payment terms, due date:** company defaults / customer terms, flagged "default". Currency is PHP unless the partner has another.
- **Document references** (SO-0045, PO-0021, INV-0102, GR-0015): exact number lookup in the company and allowed branches; "yung huling order ni ABC" → most recent, shown as a choice to confirm.
- **Accounts / bank accounts (Phase C):** match on name/code among active accounts; always confirm; never guess an account.

### Verification ("askings")
- Ask only for **required-and-missing** or **ambiguous** values. Order: partner → document reference → items → quantities → prices → location → dates → the rest.
- One short question per turn, **or** a compact checklist when 3+ small things are missing ("I still need: delivery date, payment terms. Reply like: bukas, 30 days"). Max 5 choices, each with key details. Chips carry an opaque choice token (e.g. `c:3`) mapped server-side to the id — the browser never sends ids Baiko didn't offer.
- After the last answer: **confirmation summary** (every field, value, source, flag) → "Reply ok to prepare the draft, or tell me what to change."
- Turn handler understands: picking a choice (tap, number, or name), "change qty to 10" / "gawing 10", "remove the printer", "add 2 mouse", "cancel" / "wag na" / "huwag na" / "stop", "ok" / "oo" / "sige" / "tama" / "go". Unrelated question → answer it, then remind that a draft is waiting.
- Limits: at most 6 questions per draft; after that Baiko offers to open the empty form with what it has. One pending draft per session (a new draft request asks "finish or drop the current one?").

### Pending-draft state (no migration)
- Stored in the existing `copilot_action_drafts` row (`migrations/358_copilot_agent_core.sql:64-86`): `status='pending'`, `payload.stage` = `collecting` | `confirming` | `ready`, `payload.fields` (values with sources), `payload.pending_question` and `payload.choices` (token → id). `expires_at` set explicitly: **2 hours** while asking (collecting/confirming), **30 minutes** once the card is ready (John's decision 9). When a pending draft expires, the next message gets "That draft expired. Want me to rebuild it from your answers?" The answers stay with the expired row (masked like other chat data) and "Rebuild" re-resolves them and re-checks records, prices, permission and branch. If keeping answers past expiry needs a migration, STOP and ask John.
- **Approve accepts only `stage = ready`.** Older drafts without `stage` keep today's behaviour.
- If this turns out to need a new status value, column or index → **STOP and ask John** with the migration text (rule: no new migration without John).

### Dates: holidays and Sundays
- A date that falls on a company holiday (HR holidays list, confirm source in Step 0) is **flagged, not blocked**: "25 Dec 2026 is a company holiday, continue?"
- A **delivery** date on a Sunday is flagged the same way. Other dates on Sundays are not flagged.

### Approve
- Load by `draft_id` for this user + company (existing). Re-check: not expired; `stage=ready`; module still on; **fresh** write permission for the type (same fresh check as staging-fixes 2.5); every id still exists in this company and every location is still allowed; idempotency key (existing).
- `PrefillForm`: return the seed (existing `openUIFromDraft` path / `bluearm.docSeed.<kind>`); the form opens filled; the user saves. High-risk types show the line "Check every amount — nothing is posted until you save."
- `OpenScreenOnly` (apply payments, some setup): opens the screen with a note.
- `CreateRecord`: only CRM follow-up and recurring expense (existing), using the module's own permission and validation.
- Audit with approver, draft id, type, outcome (existing `auditActionEx`). Deny marks the draft denied (existing).

### Refusals (plain words, always with a reason)
- **Payroll runs, employee records, POS (John's decision 3):** refuse for now with one short reason and a link, e.g. "I can't prepare payroll runs. Open Payroll runs to do it." Revisit after v1.
- Not supported yet: "I can't prepare <type> yet. Open <screen> to do it." + link.
- No permission: "You don't have permission to create <type>. Ask your admin for <module> → write."
- Module off: the same message as `module_enablement.go`.
- Branch: "You can only use <allowed branches>."
- Never: delete, post, approve documents, run payroll.

### Models, cost, logging
- Drafts use the medium model (qwen-plus, thinking off). Expected 2–4 calls per draft, about 10–15k tokens in and 1k out → roughly $0.005–0.008 ≈ ₱0.3–0.5 per finished draft at the 17 Dec 2026 prices and ₱64.05/USD. Counts toward D5 token limits and the ₱500 cap like any other ask.
- Every draft turn writes a `copilot_runs` row (mode `draft`, type, stage, status) and steps. Failures are logged with a reason code (`extract_failed`, `resolve_none`, `model_error`, `timeout`) — no silent fallback.

### UI (inside Baiko only — no NAV LOCK files)
- Question bubble with choice chips (label + 1–2 details), keyboard and screen-reader friendly, 44 px targets.
- Summary card (two columns on desktop, stacked at 390 px): field · value · source badge · flag icon for defaults/guesses.
- Existing `DraftCard` (`web/src/modules/help-assistant/baiko/DraftCard.tsx`) gets the risk note and source list; Approve/Deny unchanged.
- A thin "Draft waiting: Quotation for SM Seaside · Continue · Cancel" strip above the composer while a draft is pending.
- Classic fallback: if the engine is off (`COPILOT_DRAFT_ENGINE=0`) or errors, today's behaviour stays, with a clear message instead of a finance summary.
- Voice: transcript goes into the message box; the user checks and taps Send (no auto-send). Unchanged.

### Module forms
- Phase A forms already read seeds (QuotationModal, SalesOrderModal, SalesModal, PurchaseRequestModal, PurchaseOrderModal). If a seed field they ignore is needed (dates, location, tax, price), adding it is an **additive** change in a module form → **STOP for John's OK** with before/after screenshots.
- Phase B/C forms without seed support (delivery receipt, official receipt, payment voucher, goods receipt, stock entries, stock adjustments, ...) need the same small additive `takeDocSeed` hook → same STOP. John's decision 5: allowed **only to accept prefill**; no change to how the form looks or works today; before/after screenshots and John's OK each time.

### Feature flag and rollout
`COPILOT_DRAFT_ENGINE` (default off in production, on in staging) plus a per-type allow list (`COPILOT_DRAFT_TYPES=quotation,sales_order,...`) so types can be turned on one by one after their staging round.
