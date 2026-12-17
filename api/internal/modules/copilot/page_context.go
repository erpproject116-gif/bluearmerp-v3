package copilot

import (
	"regexp"
	"strconv"
	"strings"
)

// PageContext is opt-in record context inferred from the browser path (P1.12).
// Read only on the Baiko side — no route file edits.
type PageContext struct {
	DocType string `json:"doc_type,omitempty"`
	ID      int64  `json:"id,omitempty"`
	Path    string `json:"path,omitempty"`
}

var pagePatterns = []struct {
	re      *regexp.Regexp
	docType string
}{
	{regexp.MustCompile(`(?i)/app/sales/sales/(\d+)`), "sale"},
	{regexp.MustCompile(`(?i)/app/sales-order/sales-orders/(\d+)`), "so"},
	{regexp.MustCompile(`(?i)/app/purchase-order/purchase-orders/(\d+)`), "po"},
	{regexp.MustCompile(`(?i)/app/quotation/quotations/(\d+)`), "quotation"},
	{regexp.MustCompile(`(?i)/app/inventory/partners/(\d+)`), "customer"},
}

// ParsePageContext extracts a document id from known detail routes.
func ParsePageContext(pathname string) PageContext {
	path := strings.TrimSpace(pathname)
	out := PageContext{Path: path}
	for _, p := range pagePatterns {
		m := p.re.FindStringSubmatch(path)
		if len(m) == 2 {
			id, _ := strconv.ParseInt(m[1], 10, 64)
			if id > 0 {
				out.DocType = p.docType
				out.ID = id
				return out
			}
		}
	}
	return out
}

// PageContextHint is added to the user message when a detail page is open.
func PageContextHint(pc PageContext) string {
	if pc.DocType == "" || pc.ID <= 0 {
		return ""
	}
	return "The user is viewing " + pc.DocType + " id=" + strconv.FormatInt(pc.ID, 10) + " on screen. Prefer that record when relevant."
}
