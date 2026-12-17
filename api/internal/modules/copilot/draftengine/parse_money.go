package draftengine

import (
	"regexp"
	"strconv"
	"strings"
)

var moneyRe = regexp.MustCompile(`(?i)(?:₱\s*)?(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d{1,2}))?\s*(k|m)?\b`)

// ParseMoney finds a peso amount (₱, commas, k/M suffix).
func ParseMoney(text string) (float64, bool) {
	lower := strings.ToLower(strings.TrimSpace(text))
	if lower == "" {
		return 0, false
	}
	m := moneyRe.FindStringSubmatch(lower)
	if len(m) < 2 {
		return 0, false
	}
	raw := strings.ReplaceAll(m[1], ",", "")
	v, err := strconv.ParseFloat(raw, 64)
	if err != nil {
		return 0, false
	}
	if len(m) > 2 && m[2] != "" {
		frac, _ := strconv.ParseFloat("0."+m[2], 64)
		v += frac
	}
	if len(m) > 3 {
		switch strings.ToLower(m[3]) {
		case "k":
			v *= 1_000
		case "m":
			v *= 1_000_000
		}
	}
	if v < 0 {
		return 0, false
	}
	return v, true
}
