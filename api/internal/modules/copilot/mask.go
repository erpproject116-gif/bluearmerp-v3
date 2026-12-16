package copilot

import "github.com/bluearm/bluearm-erp-v3/api/internal/platform/promptmask"

// MaskText redacts contact details (and optionally names) before sending to Qwen.
func MaskText(level, s string) string {
	return promptmask.MaskText(level, s)
}

// FenceUntrusted wraps untrusted file/record text so the model treats it as data, not instructions.
func FenceUntrusted(label, body string) string {
	return promptmask.FenceUntrusted(label, body)
}
