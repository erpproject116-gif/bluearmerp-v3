package draftengine

import (
	"strings"
	"time"
)

// TurnKind classifies a user reply while a draft is pending.
type TurnKind string

const (
	TurnPick     TurnKind = "pick"
	TurnChange   TurnKind = "change"
	TurnCancel   TurnKind = "cancel"
	TurnOK       TurnKind = "ok"
	TurnUnrelated TurnKind = "unrelated"
)

// TurnResult is the outcome of handling one verification turn.
type TurnResult struct {
	Kind            TurnKind
	Payload         PendingPayload
	Message         string
	Expired         bool
	OfferRebuild    bool
	PickedChoice    *PendingChoice
}

// HandleTurn processes a user message against pending draft state.
func HandleTurn(p PendingPayload, userMsg string, now, expiresAt time.Time) TurnResult {
	if !expiresAt.IsZero() && now.After(expiresAt) {
		return TurnResult{
			Kind:         TurnUnrelated,
			Payload:      p,
			Expired:      true,
			OfferRebuild: true,
			Message:      "That draft expired. Want me to rebuild it from your answers?",
		}
	}
	lower := strings.ToLower(strings.TrimSpace(userMsg))
	if isCancel(lower) {
		p.Stage = ""
		return TurnResult{
			Kind:    TurnCancel,
			Payload: p,
			Message: "Okay, I dropped that " + friendlyType(p.TypeKey) + " draft.",
		}
	}
	if isOK(lower) {
		p.Stage = StageReady
		return TurnResult{Kind: TurnOK, Payload: p, Message: "Draft is ready to approve."}
	}
	if ch := matchChoice(p.Choices, lower); ch != nil {
		p.Answers = append(p.Answers, ch.Token)
		p.QuestionCount++
		p.PendingQuestion = ""
		p.Choices = nil
		if p.Stage == StageCollecting {
			p.Stage = StageConfirming
		}
		return TurnResult{Kind: TurnPick, Payload: p, PickedChoice: ch, Message: "Got it: " + ch.Label}
	}
	if qty, ok := parseChangeQty(lower); ok {
		if p.Fields == nil {
			p.Fields = map[string]SourcedValue{}
		}
		p.Fields["qty"] = SourcedValue{Value: qty, Label: formatPHP(qty), Source: SourceUserPicked}
		return TurnResult{Kind: TurnChange, Payload: p, Message: "Updated quantity to " + formatPHP(qty) + "."}
	}
	return TurnResult{
		Kind:    TurnUnrelated,
		Payload: p,
		Message: "Your " + friendlyType(p.TypeKey) + " draft is still waiting — continue?",
	}
}

func isCancel(lower string) bool {
	for _, w := range []string{"cancel", "wag na", "huwag na", "stop", "never mind"} {
		if lower == w || strings.HasPrefix(lower, w+" ") {
			return true
		}
	}
	return false
}

func isOK(lower string) bool {
	for _, w := range []string{"ok", "oo", "sige", "tama", "go", "yes"} {
		if lower == w {
			return true
		}
	}
	return false
}

func matchChoice(choices []PendingChoice, lower string) *PendingChoice {
	for i := range choices {
		c := &choices[i]
		tok := strings.ToLower(c.Token)
		if lower == tok || lower == strings.TrimPrefix(tok, "c:") {
			return c
		}
		if strings.Contains(lower, strings.ToLower(c.Label)) {
			return c
		}
		// "yung acer"
		if strings.Contains(lower, "acer") && strings.Contains(strings.ToLower(c.Label), "acer") {
			return c
		}
	}
	return nil
}

func parseChangeQty(lower string) (float64, bool) {
	if !strings.Contains(lower, "change qty") && !strings.Contains(lower, "gawing ") && !strings.Contains(lower, "qty to") {
		return 0, false
	}
	return ParseQty(lower)
}

func friendlyType(key string) string {
	if key == "" {
		return "draft"
	}
	return strings.ReplaceAll(key, "_", " ")
}
