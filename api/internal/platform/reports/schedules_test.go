package reports

import (
	"testing"
	"time"
)

func TestNextRunAtDailyAdvancesWhenPast(t *testing.T) {
	loc := manilaLoc()
	now := time.Date(2026, 3, 16, 10, 0, 0, 0, loc)
	next := nextRunAt(now, "daily", "06:00:00").In(loc)
	want := time.Date(2026, 3, 17, 6, 0, 0, 0, loc)
	if !next.Equal(want) {
		t.Fatalf("daily next=%v want=%v", next, want)
	}
}

func TestNextRunAtWeekly(t *testing.T) {
	loc := manilaLoc()
	now := time.Date(2026, 3, 16, 10, 0, 0, 0, loc) // Monday
	next := nextRunAt(now, "weekly", "06:00:00").In(loc)
	want := time.Date(2026, 3, 23, 6, 0, 0, 0, loc)
	if !next.Equal(want) {
		t.Fatalf("weekly next=%v want=%v", next, want)
	}
}

func TestNextRunAtMonthly(t *testing.T) {
	loc := manilaLoc()
	now := time.Date(2026, 3, 16, 10, 0, 0, 0, loc)
	next := nextRunAt(now, "monthly", "06:00:00").In(loc)
	want := time.Date(2026, 4, 16, 6, 0, 0, 0, loc)
	if !next.Equal(want) {
		t.Fatalf("monthly next=%v want=%v", next, want)
	}
}
