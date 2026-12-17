package draftengine

import (
	"regexp"
	"strconv"
	"strings"
)

var tagalogQty = map[string]float64{
	"isa": 1, "isang": 1, "uno": 1,
	"dalawa": 2, "dalawang": 2, "dos": 2,
	"tatlo": 3, "tatlong": 3, "tres": 3,
	"apat": 4, "apat na": 4,
	"lima": 5, "limang": 5,
	"anim": 6, "anim na": 6,
	"pito": 7, "pitong": 7,
	"walo": 8, "walong": 8,
	"siyam": 9, "siyam na": 9,
	"sampu": 10, "sampung": 10,
	"dosena": 12, "isang dosena": 12,
}

var qtyNumRe = regexp.MustCompile(`(?i)\b(\d+(?:\.\d+)?)\b`)

// ParseQty finds a quantity in text (digits or Tagalog number words).
func ParseQty(text string) (float64, bool) {
	lower := strings.ToLower(strings.TrimSpace(text))
	if lower == "" {
		return 0, false
	}
	// Prefer explicit digits near item-ish words, else first number.
	if m := qtyNumRe.FindStringSubmatch(lower); len(m) > 1 {
		v, err := strconv.ParseFloat(m[1], 64)
		if err == nil && v > 0 {
			return v, true
		}
	}
	for phrase, n := range tagalogQty {
		if strings.Contains(lower, phrase) {
			return n, true
		}
	}
	return 0, false
}
