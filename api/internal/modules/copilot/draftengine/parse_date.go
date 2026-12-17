package draftengine

import (
	"regexp"
	"strings"
	"time"
)

var manilaLoc = func() *time.Location {
	loc, err := time.LoadLocation("Asia/Manila")
	if err != nil {
		return time.FixedZone("Asia/Manila", 8*3600)
	}
	return loc
}()

var weekdayPH = map[string]time.Weekday{
	"sunday": time.Sunday, "linggo": time.Sunday,
	"monday": time.Monday, "lunes": time.Monday,
	"tuesday": time.Tuesday, "martes": time.Tuesday,
	"wednesday": time.Wednesday, "miyerkules": time.Wednesday,
	"thursday": time.Thursday, "huwebes": time.Thursday,
	"friday": time.Friday, "biyernes": time.Friday,
	"saturday": time.Saturday, "sabado": time.Saturday,
}

var inDaysRe = regexp.MustCompile(`(?i)\bin\s+(\d+)\s+days?\b`)

// ParseManilaDate resolves relative/explicit date words against a fixed "now" in Asia/Manila.
// Ambiguous "next Friday" returns ok=false so the caller asks.
func ParseManilaDate(text string, now time.Time) (time.Time, bool, string) {
	now = now.In(manilaLoc)
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, manilaLoc)
	lower := strings.ToLower(strings.TrimSpace(text))
	if lower == "" {
		return time.Time{}, false, ""
	}
	switch {
	case strings.Contains(lower, "ngayon") || strings.Contains(lower, "today"):
		return today, true, "today"
	case strings.Contains(lower, "bukas") || strings.Contains(lower, "tomorrow"):
		return today.AddDate(0, 0, 1), true, "bukas"
	case strings.Contains(lower, "kahapon") || strings.Contains(lower, "yesterday"):
		return today.AddDate(0, 0, -1), true, "kahapon"
	case strings.Contains(lower, "end of month") || strings.Contains(lower, "end of the month"):
		y, m, _ := today.Date()
		firstNext := time.Date(y, m+1, 1, 0, 0, 0, 0, manilaLoc)
		return firstNext.AddDate(0, 0, -1), true, "end_of_month"
	case strings.Contains(lower, "next week"):
		return today.AddDate(0, 0, 7), true, "next_week"
	}
	if m := inDaysRe.FindStringSubmatch(lower); len(m) == 2 {
		var n int
		for _, c := range m[1] {
			n = n*10 + int(c-'0')
		}
		return today.AddDate(0, 0, n), true, "in_n_days"
	}
	// Ambiguous "next Friday" — ask before resolving a weekday.
	for name := range weekdayPH {
		if strings.Contains(lower, "next "+name) {
			return time.Time{}, false, "ambiguous_next_weekday"
		}
	}
	// "sa Lunes" / "this Friday" — next occurrence including today.
	for name, wd := range weekdayPH {
		if strings.Contains(lower, "sa "+name) || strings.Contains(lower, "this "+name) {
			return nextWeekday(today, wd), true, "weekday:" + name
		}
	}
	return time.Time{}, false, ""
}

func nextWeekday(from time.Time, wd time.Weekday) time.Time {
	d := from
	for i := 0; i < 8; i++ {
		if d.Weekday() == wd {
			return d
		}
		d = d.AddDate(0, 0, 1)
	}
	return from
}

// ManilaLocation exposes Asia/Manila for tests and resolvers.
func ManilaLocation() *time.Location { return manilaLoc }
