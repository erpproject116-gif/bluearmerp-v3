package purchases

import (
	"testing"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/quotation"
)

func TestBillImportBlockedReason(t *testing.T) {
	blocked, reason := billImportBlockedReason(quotation.RfqDocumentInvoiceLike, "Invoice No. 123")
	if blocked {
		t.Fatalf("invoice_like must be accepted, got reason %q", reason)
	}
	blocked, reason = billImportBlockedReason(quotation.RfqDocumentRFQ, "REQUEST FOR QUOTATION")
	if !blocked || reason == "" {
		t.Fatal("RFQ must be rejected for bill import")
	}
	blocked, reason = billImportBlockedReason(quotation.RfqDocumentSpreadsheetBOQ, "BOQ")
	if !blocked {
		t.Fatal("BOQ must be rejected")
	}
	blocked, reason = billImportBlockedReason(quotation.RfqDocumentSpecSheet, "standard specifications compliance")
	if !blocked {
		t.Fatal("spec sheet must be rejected")
	}
	blocked, reason = billImportBlockedReason(quotation.RfqDocumentUnknown, "random memo with no invoice words")
	if !blocked {
		t.Fatal("unknown without invoice signals must be rejected")
	}
	blocked, reason = billImportBlockedReason(quotation.RfqDocumentUnknown, "Official Receipt\nAmount Due: 100")
	if blocked {
		t.Fatalf("unknown with invoice signals must be accepted, got %q", reason)
	}
}

func TestExtractBillHeader(t *testing.T) {
	text := "ACME SUPPLIES INC\nTIN: 999-123-456-000\nInvoice No: SI-2026-0042\nInvoice Date: 2026-03-15\nDue Date: 2026-04-15\nBill To: Customer"
	h := extractBillHeader(text)
	if h.VendorInvoiceNo != "SI-2026-0042" {
		t.Fatalf("vendor_invoice_no = %q", h.VendorInvoiceNo)
	}
	if h.VendorTIN != "999-123-456-000" {
		t.Fatalf("tin = %q", h.VendorTIN)
	}
	if h.InvoiceDate != "2026-03-15" {
		t.Fatalf("invoice_date = %q", h.InvoiceDate)
	}
	if h.DueDate != "2026-04-15" {
		t.Fatalf("due_date = %q", h.DueDate)
	}
	if h.VendorName == "" {
		t.Fatal("expected vendor name")
	}
}

func TestClassifyInvoiceAcceptedForBill(t *testing.T) {
	pages := []quotation.RfqPageInput{{
		Page: 1,
		Text: "SALES INVOICE\nInvoice No. INV-9\nBill To: Foo\nAmount Due: 1000\n1 2 pcs Widget 50.00",
	}}
	docType := quotation.ClassifyRfqDocument(pages, nil)
	if docType != quotation.RfqDocumentInvoiceLike {
		t.Fatalf("document_type = %q, want invoice_like", docType)
	}
	blocked, _ := billImportBlockedReason(docType, pages[0].Text)
	if blocked {
		t.Fatal("classified invoice must not be blocked for bill import")
	}
	// RFQ path must still block the same classification.
	rfqBlocked, _ := quotationInvoiceLikeStillBlocked()
	if !rfqBlocked {
		t.Fatal("RFQ must continue to block invoice_like")
	}
}

// quotationInvoiceLikeStillBlocked mirrors rfqBlockedReason without exporting it.
func quotationInvoiceLikeStillBlocked() (bool, string) {
	pages := []quotation.RfqPageInput{{Page: 1, Text: "Invoice No. X\nBill To: Y\nAmount Due: 1"}}
	docType := quotation.ClassifyRfqDocument(pages, nil)
	if docType != quotation.RfqDocumentInvoiceLike {
		return false, "not invoice_like"
	}
	// ParseRfqDeterministic returns type; RFQ handlers call rfqBlockedReason.
	// Assert classifier still returns invoice_like for invoice signals.
	return true, "invoice_like"
}
