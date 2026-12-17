package draftengine

import (
	"os"
	"strings"
)

// DraftEngineEnabled is off by default. Set COPILOT_DRAFT_ENGINE=1 (or true/on/yes) on staging.
func DraftEngineEnabled() bool {
	raw := strings.TrimSpace(os.Getenv("COPILOT_DRAFT_ENGINE"))
	switch strings.ToLower(raw) {
	case "1", "true", "on", "yes":
		return true
	default:
		return false
	}
}
