# Guided transaction pattern (v1.2)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`.


One layout for every document in BluearmERP — quote, order, delivery, invoice, return, request to buy, RFQ, bill, expense, work order, QC, service job, repair, booking, project, asset, close, BIR form, payroll request, final pay, deal. POS keeps its own counter screen (A03–A05) but its documents (sale, refund, shift) still show the same status words and chain when opened later.

Reference mockups: **A37** (anatomy, annotated), A38–A60 (one per transaction family), hubs **A61–A67** + A22 (Money) + A29 (Reports). Catalog: `inventory/transactions.csv` (94 TX-IDs, every TX mapped to a design or template).

## Anatomy (top to bottom)

| # | Part | Component (P01) | Rule |
|---|---|---|---|
| 0 | Header | `<PageHeader>` | Document type + number + counterparty as the title; amount and the one date that matters in the subline; **plain status pill** next to it. Print / More only. No primary button here when the NextAction bar is shown (no duplicate CTAs). |
| 1 | Where it is | `<LifecycleStatus steps current>` | 3–5 plain steps. Done = check, now = filled number, later = grey. On phones the label column hides and the row scrolls. |
| 2 | Document chain | `<DocumentChain docs>` | Every upstream and downstream document, each a link (type, number, one fact). Current doc highlighted; future docs dashed with "next" / "when accepted". Source of truth: `api/internal/platform/documentlifecycle/configs.go` (upstream/downstream) + per-module link columns (`so_id`, `po_id`, `gr_id`, …). |
| 3 | Next action | `<NextAction title why primary secondary>` | Exactly ONE primary action, one optional secondary. Title says what to do in plain words; subline says why / what happens. Hidden when the user lacks the permission (show the read-only note instead). |
| 4 | Lines / main | `<DataTable>` → `<CardList>` < 768 px | Columns that explain progress (Ordered / Received / Billed / Left). |
| 5 | Summary | `<KeyValue>` | Totals, VAT, withholding, terms. |
| 6 | What happens when you post | `<PostingPreview lines>` | Plain-language effect on stock, money owed, cash, tax (from the posting code: `ledger/poster.go`, `invoicejournal`, `inventorygl`, `goodsreceipt/post_tx.go`, `hr/payroll.go`, `fixedassets/*`, `manufacturing/accounting.go`). Never show debit/credit in Simple mode; Full mode keeps the journal preview. |
| 7 | Related documents | `<RelatedDocs items>` | Non-chain links (customer, recipe, contract, warranty) with status pills. |
| 8 | History | `<ActivityLog items>` | Who did what, when (Asia/Manila). Approval decisions show the approver and comment. |

Desktop: parts 1–3 full width, then a 2-column grid (`1fr 340px`): 4 left; 5–8 right. Phone (< 900 px): single column in the order above; NextAction buttons go full-width (secondary above primary so the thumb lands on primary).

## Status words (plain) ← code values

| Code (`progress_status` / status column) | Simple-mode word | Tone |
|---|---|---|
| `unconfirmed`, `draft` | Draft | draft |
| `e_approval`, `pending`, `submitted` | Waiting for your OK (approver) / Sent for approval (maker) | open |
| `confirmed`, `approved`, `completed` (pre-post) | Approved | done |
| posted / `posted_at` set | Posted | done |
| partial receive / deliver / pay | Partly received / delivered / paid | partial |
| due date passed & balance > 0 | Late | late |
| `cancelled`, `void`, `rejected` | Cancelled / Sent back | void |

Approvals go through `platform/approval` (Submit / Decide). "Send back" = Decide(reject) with a required reason.

## Module hub (`<ModuleHub>`)

KPIs (4) → "Needs you today" (`<TodoList>`, each row one action) + "Recent" → "Start something" tiles (`<StartTile icon name why count>`), one tile per transaction family in the module, counts from the same lists. Hubs: Sell A63, Buy A64, Stock A65, Make A66, Service A67, People A61, CRM A62, Money A22, Reports A29.

## Icons and motion

Lucide subset only (`<Icon name>` from `icons.generated.ts`); chain arrows `ui-chevron-right`; NextAction `ui-arrow-right`. Step change uses `--motion-dur-2` + `--motion-ease-standard`; nothing animates under `prefers-reduced-motion`. Empty chain ("No documents yet") uses the v1.1 empty state.

## States

Loading: skeleton for header + chain. Error: banner above NextAction, keep the document visible. Offline: NextAction disabled with "You're offline — we'll keep this as a draft". No permission: NextAction replaced by "Only owners can approve bills over ₱5,000" (rule text from the approval rule). Posted / closed period: read-only, NextAction becomes the next document or nothing.
