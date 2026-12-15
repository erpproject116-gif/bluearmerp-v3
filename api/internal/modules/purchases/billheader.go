package purchases

import (
	"regexp"
	"strings"
)

var (
	billInvoiceNoRe = regexp.MustCompile(`(?i)(?:invoice\s*(?:no\.?|number|#)|si\s*(?:no\.?|#)|or\s*(?:no\.?|#))\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9\-_/]{2,40})`)
	billTinRe       = regexp.MustCompile(`(?i)(?:tin|tax\s*id)\s*[:#]?\s*([0-9]{3}[\-\s]?[0-9]{3}[\-\s]?[0-9]{3}[\-\s]?[0-9]{3,5})`)
	billDateRe      = regexp.MustCompile(`(?i)(?:invoice\s*date|date\s*issued|dated?)\s*[:#]?\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4})`)
	billDueDateRe   = regexp.MustCompile(`(?i)(?:due\s*date|payment\s*due)\s*[:#]?\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4})`)
	billVendorRe    = regexp.MustCompile(`(?i)(?:from|supplier|vendor|sold\s*by|merchant)\s*[:#]?\s*(.+)`)
	billInvoiceSig  = regexp.MustCompile(`(?i)\b(?:invoice\s+no\.?|bill\s+to|amount\s+due|official\s+receipt|sales\s+invoice)\b`)
)

// BillHeader is allowlisted header fields for purchases seed / modal apply.
type BillHeader struct {
	VendorName       string `json:"vendor_name,omitempty"`
	VendorTIN        string `json:"vendor_tin,omitempty"`
	VendorInvoiceNo  string `json:"vendor_invoice_no,omitempty"`
	InvoiceDate      string `json:"invoice_date,omitempty"`
	DueDate          string `json:"due_date,omitempty"`
	Notes            string `json:"notes,omitempty"`
}

func extractBillHeader(fullText string) BillHeader {
	h := BillHeader{}
	if m := billInvoiceNoRe.FindStringSubmatch(fullText); len(m) > 1 {
		h.VendorInvoiceNo = strings.TrimSpace(m[1])
	}
	if m := billTinRe.FindStringSubmatch(fullText); len(m) > 1 {
		h.VendorTIN = normalizeTIN(m[1])
	}
	if m := billDateRe.FindStringSubmatch(fullText); len(m) > 1 {
		h.InvoiceDate = normalizeLooseDate(m[1])
	}
	if m := billDueDateRe.FindStringSubmatch(fullText); len(m) > 1 {
		h.DueDate = normalizeLooseDate(m[1])
	}
	if m := billVendorRe.FindStringSubmatch(fullText); len(m) > 1 {
		name := strings.TrimSpace(m[1])
		name = strings.Split(name, "\n")[0]
		if len(name) > 120 {
			name = name[:120]
		}
		if name != "" && !strings.EqualFold(name, "invoice") {
			h.VendorName = name
		}
	}
	if h.VendorName == "" {
		h.VendorName = guessVendorFromFirstLines(fullText)
	}
	return h
}

func normalizeTIN(raw string) string {
	digits := regexp.MustCompile(`\D`).ReplaceAllString(raw, "")
	if len(digits) < 9 {
		return strings.TrimSpace(raw)
	}
	if len(digits) >= 12 {
		return digits[:3] + "-" + digits[3:6] + "-" + digits[6:9] + "-" + digits[9:12]
	}
	return digits[:3] + "-" + digits[3:6] + "-" + digits[6:9]
}

func normalizeLooseDate(raw string) string {
	s := strings.TrimSpace(strings.ReplaceAll(raw, "/", "-"))
	parts := strings.Split(s, "-")
	if len(parts) != 3 {
		return s
	}
	// Prefer ISO when year is first or last.
	if len(parts[0]) == 4 {
		return pad2(parts[0]) + "-" + pad2(parts[1]) + "-" + pad2(parts[2])
	}
	if len(parts[2]) == 4 {
		return pad2(parts[2]) + "-" + pad2(parts[0]) + "-" + pad2(parts[1])
	}
	if len(parts[2]) == 2 {
		return "20" + pad2(parts[2]) + "-" + pad2(parts[0]) + "-" + pad2(parts[1])
	}
	return s
}

func pad2(s string) string {
	s = strings.TrimSpace(s)
	if len(s) == 1 {
		return "0" + s
	}
	return s
}

func guessVendorFromFirstLines(text string) string {
	lines := strings.Split(text, "\n")
	for _, ln := range lines {
		t := strings.TrimSpace(ln)
		if t == "" || len(t) < 3 {
			continue
		}
		low := strings.ToLower(t)
		if strings.Contains(low, "invoice") || strings.Contains(low, "receipt") ||
			strings.Contains(low, "tin") || strings.HasPrefix(low, "date") {
			continue
		}
		if len(t) > 120 {
			t = t[:120]
		}
		return t
	}
	return ""
}

func hasInvoiceSignals(text string) bool {
	return billInvoiceSig.MatchString(text)
}
