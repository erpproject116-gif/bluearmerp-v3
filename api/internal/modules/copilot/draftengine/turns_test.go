package draftengine

import (
	"strings"
	"testing"
	"time"
)

func TestTurns_M1PickChangeOK(t *testing.T) {
	qb := QuestionBuilder{}
	store := sampleStore()
	partners := ResolvePartners(store, 10, "sm seaside", "customer")
	q, choices := qb.BuildPartnerQuestion(partners)
	if q == "" || len(choices) < 2 {
		t.Fatalf("partner question: %s %+v", q, choices)
	}
	p := PendingPayload{
		Stage: StageCollecting, TypeKey: "quotation",
		PendingQuestion: q, Choices: choices,
	}
	now := time.Date(2026, 12, 17, 12, 0, 0, 0, ManilaLocation())
	exp := now.Add(CollectingTTL)

	r1 := HandleTurn(p, "c:1", now, exp)
	if r1.Kind != TurnPick || r1.PickedChoice == nil || r1.PickedChoice.RefID != partners[0].ID {
		t.Fatalf("pick1 %+v", r1)
	}
	items := ResolveItems(store, 10, "laptops")
	iq, ichoices := qb.BuildItemQuestion(items)
	r1.Payload.PendingQuestion = iq
	r1.Payload.Choices = ichoices
	r2 := HandleTurn(r1.Payload, "yung acer", now, exp)
	if r2.Kind != TurnPick || r2.PickedChoice == nil || !containsFold(r2.PickedChoice.Label, "Acer") {
		t.Fatalf("pick item %+v", r2)
	}
	r3 := HandleTurn(r2.Payload, "change qty to 10", now, exp)
	if r3.Kind != TurnChange {
		t.Fatalf("change %+v", r3)
	}
	r4 := HandleTurn(r3.Payload, "ok", now, exp)
	if r4.Kind != TurnOK || r4.Payload.Stage != StageReady || !CanApprove(r4.Payload.Stage) {
		t.Fatalf("ok %+v", r4)
	}
}

func TestTurns_M2Cancel(t *testing.T) {
	p := PendingPayload{Stage: StageCollecting, TypeKey: "quotation"}
	now := time.Now()
	r := HandleTurn(p, "wag na", now, now.Add(time.Hour))
	if r.Kind != TurnCancel || !containsFold(r.Message, "dropped") {
		t.Fatalf("%+v", r)
	}
}

func TestTurns_M3TopicSwitchKeepsDraft(t *testing.T) {
	p := PendingPayload{Stage: StageCollecting, TypeKey: "quotation"}
	now := time.Now()
	r := HandleTurn(p, "magkano utang ni ABC?", now, now.Add(time.Hour))
	if r.Kind != TurnUnrelated || !containsFold(r.Message, "waiting") {
		t.Fatalf("%+v", r)
	}
	if r.Payload.Stage != StageCollecting {
		t.Fatal("draft stage must remain")
	}
}

func TestTurns_M4ApproveRefusedUnlessReady(t *testing.T) {
	if CanApprove(StageCollecting) || CanApprove(StageConfirming) {
		t.Fatal("approve only when ready")
	}
	if !CanApprove(StageReady) {
		t.Fatal("ready should approve")
	}
}

func TestTurns_ExpiredOffersRebuild(t *testing.T) {
	p := PendingPayload{Stage: StageCollecting, TypeKey: "quotation", Answers: []string{"c:1"}}
	now := time.Date(2026, 12, 17, 15, 0, 0, 0, ManilaLocation())
	exp := now.Add(-time.Minute)
	r := HandleTurn(p, "c:2", now, exp)
	if !r.Expired || !r.OfferRebuild {
		t.Fatalf("%+v", r)
	}
}

func containsFold(s, sub string) bool {
	return strings.Contains(strings.ToLower(s), strings.ToLower(sub))
}
