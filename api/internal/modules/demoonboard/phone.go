package demoonboard

import (
	"strings"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/validation"
)

// normalizePHMobile delegates to shared PH mobile validation.
func normalizePHMobile(raw string) (string, bool) {
	return validation.NormalizePHMobile(raw)
}

// optionalDemoSignupMobile accepts blank mobile or a valid PH mobile (E.164).
func optionalDemoSignupMobile(raw string) (mobile string, fieldErr string) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return "", ""
	}
	mobile, ok := normalizePHMobile(trimmed)
	if !ok {
		return "", "Enter a valid Philippine mobile number (e.g. 0917 123 4567)."
	}
	return mobile, ""
}
