package copilot

import "time"

var manilaLoc = func() *time.Location {
	loc, err := time.LoadLocation("Asia/Manila")
	if err != nil {
		return time.FixedZone("Asia/Manila", 8*3600)
	}
	return loc
}()

// ManilaDate returns YYYY-MM-DD in Asia/Manila for usage windows.
func ManilaDate(now time.Time) string {
	return now.In(manilaLoc).Format("2006-01-02")
}

// ManilaMonthStart returns the first day of the Manila calendar month as YYYY-MM-DD.
func ManilaMonthStart(now time.Time) string {
	t := now.In(manilaLoc)
	return time.Date(t.Year(), t.Month(), 1, 0, 0, 0, 0, manilaLoc).Format("2006-01-02")
}
