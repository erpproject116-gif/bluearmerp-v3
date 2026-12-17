package draftengine

import (
	"strings"
	"testing"
)

func TestGateIntent_PhaseAPhrases(t *testing.T) {
	cases := []struct {
		phrase string
		want   string
	}{
		{"create me a quotaion for sm seaside they want to order 5 laptops", "quotation"},
		{"gawa ka ng quotation para sa SM Seaside, 5 laptop at 2 printer", "quotation"},
		{"pa-draft ng qoute kay ABC Trading 10 boxes bond paper", "quotation"},
		{"create a sales order for SM Seaside 5 laptops deliver next Friday", "sales_order"},
		{"gawan mo ng SO si ABC Trading, 20 reams bond paper, deliver bukas", "sales_order"},
		{"make an sales ordr from quotation Q-0012", "sales_order"},
		{"invoice SM Seaside for 5 laptops at list price", "sales_invoice"},
		{"gawa ng sales invoice kay ABC Trading para sa SO-0045", "sales_invoice"},
		{"bill sm seaside 3 unts printer ink, due in 30 days", "sales_invoice"},
		{"request to buy 10 laptops for the Cebu branch", "purchase_request"},
		{"pa-PR ng 5 toner HP 680 para sa office", "purchase_request"},
		{"purchse request 20 reams bond paper", "purchase_request"},
		{"create a PO to Acer Philippines for 10 laptops", "purchase_order"},
		{"order tayo kay Acer ng 10 laptop, same price as last time", "purchase_order"},
		{"make purchse order from PR-0033", "purchase_order"},
	}
	for _, c := range cases {
		got := GateIntent(c.phrase, nil)
		if got.Kind != IntentDraft || got.TypeKey != c.want || !got.Supported {
			t.Fatalf("%q → kind=%s type=%s supported=%v want draft/%s/true (reason=%s)",
				c.phrase, got.Kind, got.TypeKey, got.Supported, c.want, got.Reason)
		}
	}
}

func TestGateIntent_PhaseBNotSupportedYet(t *testing.T) {
	cases := []struct {
		phrase string
		want   string
	}{
		{"create delivery receipt for SO-0045, all remaining items", "delivery_receipt"},
		{"transfer 5 laptops from Main to Cebu branch", "stock_transfer"},
		{"adjust stock: 2 laptops missing at Cebu after count", "stock_adjustment"},
		{"receive PO-0021, all items arrived", "goods_receipt"},
	}
	for _, c := range cases {
		got := GateIntent(c.phrase, nil)
		if got.Kind != IntentDraft || got.TypeKey != c.want || got.Supported {
			t.Fatalf("%q → kind=%s type=%s supported=%v want draft/%s/false",
				c.phrase, got.Kind, got.TypeKey, got.Supported, c.want)
		}
		msg := NotSupportedYetMessage(got.TypeKey)
		if !strings.Contains(strings.ToLower(msg), "yet") {
			t.Fatalf("refusal missing yet: %s", msg)
		}
	}
}

func TestGateIntent_NegativesSection2(t *testing.T) {
	cases := []struct {
		phrase string
		kind   IntentKind
	}{
		{"show quotations for SM Seaside", IntentQuestion},
		{"how do I create a quotation?", IntentHelp},
		{"paano gumawa ng PO?", IntentHelp},
		{"ilan ang quotation natin this month?", IntentQuestion},
		{"magkano binili ni SM Seaside last month?", IntentQuestion},
		{"what's the status of PO-0021?", IntentQuestion},
	}
	for _, c := range cases {
		got := GateIntent(c.phrase, nil)
		if got.Kind != c.kind {
			t.Fatalf("%q → kind=%s want %s (type=%s reason=%s)",
				c.phrase, got.Kind, c.kind, got.TypeKey, got.Reason)
		}
		if got.Kind == IntentDraft {
			t.Fatalf("%q must not be draft", c.phrase)
		}
	}
}

func TestGateIntent_FakeModelTieBreak(t *testing.T) {
	fake := func(q string) IntentResult {
		return IntentResult{Kind: IntentHelp, Reason: "fake_model"}
	}
	got := GateIntent("quotation SM Seaside somehow", fake)
	if got.Kind != IntentHelp || got.Reason != "fake_model" {
		t.Fatalf("expected fake model help, got %+v", got)
	}
}

func TestToolsFallbackMessage(t *testing.T) {
	msg := UnsureSuggestionsMessage()
	if !strings.Contains(msg, "did you mean") {
		t.Fatalf("unexpected: %s", msg)
	}
}
