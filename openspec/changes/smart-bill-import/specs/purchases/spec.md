# Spec — Smart Bill Import (Phase 1)

## Requirement

Users with `purchases.purchases_new` can upload a supplier invoice/receipt PDF or image, review extracted header and lines, match inventory items, and apply into a new Purchases form. Nothing is saved until the user clicks Save.

## Acceptance

1. Invoice-like OCR text returns header fields and lines; RFQ/BOQ text is rejected.
2. Match returns `item_id` when found; otherwise unmatched flag/score for UI.
3. Apply prefills vendor, vendor invoice no., dates, notes, and lines on the create form.
4. Import path does not create supplier invoices, JE, or 2307 certificates.
5. Quotation RFQ import continues to block `invoice_like`.

## Phase 2 — Withholding prefill

1. Parse may return `withholding_lines` when ATC/rate/base signals are present; match ATC to active `fin_withholding_tax_codes`.
2. Seed allowlist keeps rows with `tax_code_id` + `base_amount > 0` (max 10).
3. Bill import apply and purchases doc-seed apply prefill Purchases withholding UI.
4. Import still does not call `POST /statutory/2307-certificates` or issue certificates.
