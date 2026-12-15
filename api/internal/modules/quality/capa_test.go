package quality

import "testing"

func TestNormalizeCapaStatus(t *testing.T) {
	cases := []struct {
		in   string
		want string
		ok   bool
	}{
		{"open", "open", true},
		{" in_review ", "in_review", true},
		{"closed", "closed", true},
		{"", "", false},
		{"done", "", false},
		{"OPEN", "", false},
	}
	for _, tc := range cases {
		got, ok := normalizeCapaStatus(tc.in)
		if ok != tc.ok || got != tc.want {
			t.Fatalf("normalizeCapaStatus(%q) = (%q, %v); want (%q, %v)", tc.in, got, ok, tc.want, tc.ok)
		}
	}
}

func TestCapaClosedAtSQL(t *testing.T) {
	clause, apply := capaClosedAtSQL("closed")
	if !apply || clause != "closed_at = now()" {
		t.Fatalf("closed: got %q apply=%v", clause, apply)
	}
	clause, apply = capaClosedAtSQL("open")
	if !apply || clause != "closed_at = null" {
		t.Fatalf("open: got %q apply=%v", clause, apply)
	}
	clause, apply = capaClosedAtSQL("in_review")
	if !apply || clause != "closed_at = null" {
		t.Fatalf("in_review: got %q apply=%v", clause, apply)
	}
	clause, apply = capaClosedAtSQL("")
	if apply || clause != "" {
		t.Fatalf("empty: got %q apply=%v", clause, apply)
	}
}
