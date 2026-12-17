package aibudget

import "time"

var manilaLoc = func() *time.Location {
	loc, err := time.LoadLocation("Asia/Manila")
	if err != nil {
		return time.FixedZone("Asia/Manila", 8*3600)
	}
	return loc
}()

// UsageDate returns YYYY-MM-DD in Asia/Manila for usage windows.
func UsageDate(now time.Time) string {
	return now.In(manilaLoc).Format("2006-01-02")
}

// MonthStart returns the first Manila calendar day of the month as YYYY-MM-DD.
func MonthStart(now time.Time) string {
	t := now.In(manilaLoc)
	return time.Date(t.Year(), t.Month(), 1, 0, 0, 0, 0, manilaLoc).Format("2006-01-02")
}