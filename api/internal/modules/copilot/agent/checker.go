package agent

import (
	"regexp"
	"strconv"
	"strings"
)

var moneyRe = regexp.MustCompile(`₱\s?[\d,]+(?:\.\d{1,2})?`)
var bareNumRe = regexp.MustCompile(`(?i)(?:₱\s?)?(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+\.\d{2})\b`)

// Source is a citation pointing at a tool row the answer used.
type Source struct {
	Tool   string `json:"tool"`
	Label  string `json:"label"`
	Detail string `json:"detail,omitempty"`
}

// CheckResult is the answer checker output (P1.9).
type CheckResult struct {
	OK             bool     `json:"ok"`
	Unsupported    []string `json:"unsupported_numbers,omitempty"`
	Sources        []Source `json:"sources"`
	SanitizedAnswer string  `json:"sanitized_answer,omitempty"`
}

// CheckAnswer ensures money-like numbers in the answer appear in tool payloads.
func CheckAnswer(answer string, toolPayloads map[string]string) CheckResult {
	out := CheckResult{OK: true, Sources: []Source{}}
	blob := strings.Builder{}
	for name, payload := range toolPayloads {
		blob.WriteString(payload)
		blob.WriteByte('\n')
		out.Sources = append(out.Sources, Source{Tool: name, Label: name, Detail: "tool result"})
	}
	hay := normalizeNums(blob.String())
	for _, m := range moneyRe.FindAllString(answer, -1) {
		n := normalizeNums(m)
		if n == "" {
			continue
		}
		if !strings.Contains(hay, n) {
			out.OK = false
			out.Unsupported = append(out.Unsupported, m)
		}
	}
	// Also catch bare amounts with thousands separators.
	for _, m := range bareNumRe.FindAllString(answer, -1) {
		if strings.Contains(m, "₱") {
			continue // already covered
		}
		n := normalizeNums(m)
		if len(n) < 4 { // skip tiny ints like years/qty 1–999 without decimal context
			continue
		}
		if !strings.Contains(hay, n) {
			out.OK = false
			out.Unsupported = append(out.Unsupported, m)
		}
	}
	if !out.OK {
		out.SanitizedAnswer = answer + "\n\n(Some figures were removed because they were not in the live tool data. Please re-check the linked screens.)"
		for _, bad := range out.Unsupported {
			out.SanitizedAnswer = strings.ReplaceAll(out.SanitizedAnswer, bad, "[amount not in tools]")
		}
	}
	return out
}

func normalizeNums(s string) string {
	s = strings.ReplaceAll(s, ",", "")
	s = strings.ReplaceAll(s, "₱", "")
	s = strings.TrimSpace(s)
	if f, err := strconv.ParseFloat(s, 64); err == nil {
		return strconv.FormatFloat(f, 'f', -1, 64)
	}
	// strip non-digits except dot for embedded strings
	var b strings.Builder
	for _, r := range s {
		if (r >= '0' && r <= '9') || r == '.' {
			b.WriteRune(r)
		}
	}
	return b.String()
}
