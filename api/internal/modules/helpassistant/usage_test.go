package helpassistant

import (
	"testing"
	"time"
)

func TestManilaUsageDate_UTCEveningIsNextManilaMorning(t *testing.T) {
	// 23:30 UTC = 07:30 Asia/Manila next calendar day? 23:30 UTC = 07:30 Manila same calendar day offset +8.
	// 16 Dec 2026 23:30 UTC → 17 Dec 2026 07:30 Manila.
	utc := time.Date(2026, 12, 16, 23, 30, 0, 0, time.UTC)
	got := ManilaUsageDate(utc)
	if got != "2026-12-17" {
		t.Fatalf("got %s want 2026-12-17", got)
	}
}

func TestManilaUsageDate_UTCMorningSameManilaDay(t *testing.T) {
	utc := time.Date(2026, 12, 16, 1, 0, 0, 0, time.UTC) // 09:00 Manila
	got := ManilaUsageDate(utc)
	if got != "2026-12-16" {
		t.Fatalf("got %s want 2026-12-16", got)
	}
}
