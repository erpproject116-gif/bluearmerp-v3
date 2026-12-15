# Design — smart-bill-import Phase 1

## Spike A (OCR share vs fork)

**Decision: bill-specific client** under `web/src/modules/finance/supplier-invoices/billDocumentOcr.ts`.

- Copies low-level Tesseract/PDF canvas patterns from `rfqDocumentOcr.ts`.
- Does **not** export RFQ types or change Smart RFQ imports.
- Phase 1 supports PDF + common images only (receipts/SI photos). No spreadsheet/DOCX path.

## API

Mount new package `api/internal/modules/purchases` at `/api/v1/purchases`:

| Method | Path | Permission |
|--------|------|------------|
| POST | `/bill-import/parse` | `purchases.purchases_new` write |
| POST | `/bill-import/match-items` | `purchases.purchases_new` write |

### Parse

1. Input: `{ pages: [{ page, text, words? }] }` (client OCR).
2. Classify via `quotation.ClassifyRfqDocument` on page text.
3. Accept: `invoice_like`. Also accept `unknown` when invoice header regex hits (TIN / Invoice No / Bill To).
4. Reject: `rfq`, gov types, `spreadsheet_boq`, `spec_sheet` with clear reason.
5. Header extract (regex): vendor name, TIN, vendor_invoice_no, invoice_date, due_date, notes snippet.
6. Lines: reuse `quotation.ParseRfqDeterministic` on pages (no AI/VL). Cap 200 lines.
7. Response: `{ document_type, blocked, blocked_reason?, header, lines, partner_candidates? }`.

### Match

- Body: `{ lines, partner_id? }`.
- Reuse `quotation.MatchRfqLines`; return `item_id` or null + `match_score` + alternatives.
- Unmatched lines keep description/qty/price for user review.

## Seed

Extend `sanitizeDocSeedPayload` + `DocSeed` with allowlisted:

- `vendor_invoice_no`, `invoice_date`, `due_date`, `notes` (bounded strings)
- existing partner + lines

`SupplierInvoiceModal` apply path must set these (today clears header after reading lines).

## UI

- `BillImportModal` opened from new Purchases `SupplierInvoiceModal` header action.
- Review lines → Apply stages in-memory into the open modal (and/or `stageDocSeed` if remount). Prefer direct `onApply` callback like RFQ so the open modal updates without remount race.
- Never call Save from import.

## Rate limit

Register `/bill-import/parse` as expensive tier alongside RFQ import if limiter path-matches.

## Out of Phase 1

VL, WHT lines, Baiko `run_smart_bill`, statutory certificate create.
