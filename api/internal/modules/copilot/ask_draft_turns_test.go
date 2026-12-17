package copilot

import (
	"testing"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/copilot/draftengine"
)

func TestPendingPayloadRoundTrip(t *testing.T) {
	in := draftengine.PendingPayload{
		Stage:           draftengine.StageCollecting,
		TypeKey:         "quotation",
		PendingQuestion: "Which customer?",
		QuestionCount:   1,
		Answers:         []string{"c:1"},
		Choices: []draftengine.PendingChoice{
			{Token: "c:1", Label: "Acme", Detail: "Makati", RefID: 42, RefKind: "partner"},
		},
	}
	base := map[string]any{"note": "create quotation for acme"}
	raw := pendingToPayload(base, in)
	out := payloadToPending(raw)
	if out.Stage != in.Stage || out.TypeKey != in.TypeKey || out.PendingQuestion != in.PendingQuestion {
		t.Fatalf("stage/type/question mismatch: %+v", out)
	}
	if out.QuestionCount != 1 || len(out.Answers) != 1 || out.Answers[0] != "c:1" {
		t.Fatalf("answers: %+v", out)
	}
	if len(out.Choices) != 1 || out.Choices[0].RefID != 42 || out.Choices[0].Label != "Acme" {
		t.Fatalf("choices: %+v", out.Choices)
	}
	if raw["note"] != "create quotation for acme" {
		t.Fatalf("base fields lost: %+v", raw)
	}
}
