package draftengine

import "strings"

// CapOpenQty caps a delivery/receipt quantity to the remaining open quantity.
func CapOpenQty(requested, open float64) (qty float64, capped bool) {
	if open < 0 {
		open = 0
	}
	if requested <= open {
		return requested, false
	}
	return open, true
}

// DocRefHit is a document number match in-company.
type DocRefHit struct {
	ID       int64
	Number   string
	Kind     string
	TenantID int64
	OpenQty  float64
}

// ResolveDocRefs matches document numbers within one tenant.
func ResolveDocRefs(docs []DocRefHit, tenantID int64, text string) []DocRefHit {
	needle := strings.ToLower(strings.TrimSpace(text))
	if needle == "" {
		return nil
	}
	var hits []DocRefHit
	for _, d := range docs {
		if d.TenantID != tenantID {
			continue
		}
		num := strings.ToLower(strings.TrimSpace(d.Number))
		if num == needle || strings.Contains(num, needle) || strings.Contains(needle, num) {
			hits = append(hits, d)
		}
	}
	return hits
}
