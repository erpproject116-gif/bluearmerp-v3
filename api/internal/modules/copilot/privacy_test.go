package copilot

import (
	"strings"
	"testing"
)

func TestPrivacyNoticeText_MentionsRunsAndVoiceUsage(t *testing.T) {
	txt := privacyNoticeText()
	for _, sub := range []string{"run records", "voice time/cost"} {
		if !strings.Contains(txt, sub) {
			t.Fatalf("notice should mention %q", sub)
		}
	}
}