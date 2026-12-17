package draftengine

import "testing"

func TestGateIntent_PhaseBPhrasesWhenEnabled(t *testing.T) {
	PhaseBEnabled = true
	defer func() { PhaseBEnabled = false }()
	cases := []struct {
		phrase, want string
	}{
		{"create delivery receipt for SO-0045, all remaining items", "delivery_receipt"},
		{"transfer 5 laptops from Main to Cebu branch", "stock_transfer"},
		{"create a RFQ for 50 laptops", "rfq"},
	}
	for _, c := range cases {
		got := GateIntent(c.phrase, nil)
		if got.Kind != IntentDraft || got.TypeKey != c.want || !got.Supported {
			t.Fatalf("%q → %+v want draft/%s", c.phrase, got, c.want)
		}
	}
}
