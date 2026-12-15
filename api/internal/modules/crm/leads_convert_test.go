package crm

import (
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

// Guards Phase 1 durable lead→quote link: convert must write lead_id on quo_quotations.
func TestConvertLeadToQuotationWritesLeadID(t *testing.T) {
	_, thisFile, _, ok := runtime.Caller(0)
	if !ok {
		t.Fatal("runtime.Caller failed")
	}
	src, err := os.ReadFile(filepath.Join(filepath.Dir(thisFile), "leads.go"))
	if err != nil {
		t.Fatal(err)
	}
	text := string(src)
	if !strings.Contains(text, "lead_id") {
		t.Fatal("convertLeadToQuotation must reference lead_id")
	}
	// Insert column list and value placeholder for lead.ID
	if !strings.Contains(text, "created_by_user_id, notes, lead_id") {
		t.Fatal("quotation insert must include lead_id column")
	}
	if !strings.Contains(text, "noteFromLead(lead), lead.ID") {
		t.Fatal("quotation insert must pass lead.ID into lead_id")
	}
}
