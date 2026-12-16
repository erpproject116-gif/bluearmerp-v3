package copilot

import (
	"strings"
	"testing"
)

func TestSummarizePromptIsMasked(t *testing.T) {
	query := "Call +639175551234 or email boss@acme.demo"
	packed := `{"partner_name":"Juan Cruz","email":"a@b.co"}`
	level := "contacts"
	maskedQ := MaskText(level, query)
	maskedP := MaskText(level, packed)
	user := maskedQ + "\n" + FenceUntrusted("tools", maskedP)
	for _, bad := range []string{"+639175551234", "boss@acme.demo", "a@b.co"} {
		if strings.Contains(user, bad) {
			t.Fatalf("leak %q in %q", bad, user)
		}
	}
	if !strings.Contains(user, "<<<UNTRUSTED_TOOLS_START>>>") {
		t.Fatal("expected fence")
	}
}
