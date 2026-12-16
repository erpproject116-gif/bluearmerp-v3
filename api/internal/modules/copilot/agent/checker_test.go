package agent

import "testing"

func TestCheckAnswer_OK(t *testing.T) {
	got := CheckAnswer("Cash in is ₱12,345.50 this month.", map[string]string{
		"cash_position": `{"inflow_mtd":12345.5}`,
	})
	if !got.OK {
		t.Fatalf("%+v", got)
	}
}

func TestCheckAnswer_RejectsInvented(t *testing.T) {
	got := CheckAnswer("You have ₱999,999.00 in cash.", map[string]string{
		"cash_position": `{"inflow_mtd":100}`,
	})
	if got.OK || len(got.Unsupported) == 0 {
		t.Fatalf("%+v", got)
	}
}
