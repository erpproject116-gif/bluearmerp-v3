package copilot

import (
	"strings"
	"testing"
)

func TestRollSummary(t *testing.T) {
	s := RollSummary("", "cash?", "₱10,000")
	if s == "" || !strings.Contains(s, "cash?") || !strings.Contains(s, "₱10,000") {
		t.Fatalf("summary=%q", s)
	}
	s2 := RollSummary(s, "again?", "ok")
	if len(s2) < len(s) {
		t.Fatalf("rolling summary should grow: %q -> %q", s, s2)
	}
}
