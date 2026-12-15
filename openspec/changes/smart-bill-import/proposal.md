# Smart Bill Import (Phase 1)

**Change id:** `smart-bill-import`

## Why

PH SMEs get supplier invoices and receipts as photos/PDFs. RFQ OCR exists but **blocks** `invoice_like` documents from becoming quotations. There is no path to stage a Purchases (supplier invoice) draft from a scanned bill.

## What changes (Phase 1)

- Client OCR for PDF/images (bill-specific module; does not alter RFQ OCR types).
- API `/api/v1/purchases/bill-import/parse` and `/match-items` (text/OCR parse only; **no VL**).
- Accept invoice/receipt-like docs; **reject** RFQ/BOQ/spec sheets.
- Extend purchases doc-seed allowlist with header fields; Purchases create modal applies them.
- Import UI inside Purchases create (mirror Smart RFQ entry), seed → user Save unconfirmed. **No autopost.**

## Locked decisions (B1–B5)

| Id | Answer |
|----|--------|
| B1 MVP | Header + lines + vendor match only |
| B2 VL | No — VL stays RFQ-only |
| B3 Permission | `purchases.purchases_new` |
| B4 Extra Internal AI | None — verify only |
| B5 API path | `/api/v1/purchases/bill-import/*` |
| 2307 | Phase 2 = WHT seed/modal prefill only (no certificate auto-create) |
| OCR | Bill-specific client forked from RFQ OCR helpers |

## What does NOT change

- RFQ `invoice_like` / `spec_sheet` block for quotations.
- Baiko tools (Phase 3), WHT/2307 certificate writers (Phase 2+).
- NAV LOCK protected files; CMS generate tenant gate; autopost.

## Done when

- Invoice fixture parses to header+lines; RFQ fixture rejected for bill import.
- Seed sanitizer keeps header fields; other seed kinds unchanged.
- Modal prefills vendor invoice no. / dates / lines; unmatched items visible; import never Saves.
- RFQ invoice_like block tests still green; `check:nav` passes.
