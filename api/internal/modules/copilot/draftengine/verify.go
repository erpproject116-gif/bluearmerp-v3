package draftengine

import (
	"fmt"
	"strings"
)

// QuestionBuilder builds one short question or a compact checklist.
type QuestionBuilder struct {
	MaxChoices int
}

// BuildPartnerQuestion asks which partner when 2–5 hits.
func (q QuestionBuilder) BuildPartnerQuestion(hits []PartnerHit) (string, []PendingChoice) {
	if q.MaxChoices <= 0 {
		q.MaxChoices = 5
	}
	if len(hits) > q.MaxChoices {
		hits = hits[:q.MaxChoices]
	}
	choices := make([]PendingChoice, 0, len(hits))
	for i, h := range hits {
		detail := h.City
		if h.LastDocDate != "" {
			if detail != "" {
				detail += ", "
			}
			detail += "last doc " + h.LastDocDate
		}
		choices = append(choices, PendingChoice{
			Token:   fmt.Sprintf("c:%d", i+1),
			Label:   h.Name,
			Detail:  detail,
			RefID:   h.ID,
			RefKind: "partner",
		})
	}
	return "Which customer?", choices
}

// BuildItemQuestion asks which item when several match.
func (q QuestionBuilder) BuildItemQuestion(hits []ItemHit) (string, []PendingChoice) {
	if q.MaxChoices <= 0 {
		q.MaxChoices = 5
	}
	if len(hits) > q.MaxChoices {
		hits = hits[:q.MaxChoices]
	}
	choices := make([]PendingChoice, 0, len(hits))
	for i, h := range hits {
		detail := fmt.Sprintf("₱%s, %.0f in stock", formatPHP(h.ListPrice), h.StockQty)
		choices = append(choices, PendingChoice{
			Token:   fmt.Sprintf("c:%d", i+1),
			Label:   h.Name,
			Detail:  detail,
			RefID:   h.ID,
			RefKind: "item",
		})
	}
	return "Which item?", choices
}

// ConfirmationSummary lists every field with source for the user to ok/change.
func ConfirmationSummary(fields map[string]SourcedValue, lines []map[string]SourcedValue) string {
	var b strings.Builder
	b.WriteString("Please check:\n")
	for k, v := range fields {
		fmt.Fprintf(&b, "- %s: %s (%s)", k, v.Label, v.Source)
		if v.Flagged {
			b.WriteString(" — check")
		}
		b.WriteByte('\n')
	}
	for i, line := range lines {
		fmt.Fprintf(&b, "- line %d:", i+1)
		for k, v := range line {
			fmt.Fprintf(&b, " %s=%s", k, v.Label)
			_ = v
		}
		b.WriteByte('\n')
	}
	b.WriteString("Reply ok to prepare the draft, or tell me what to change.")
	return b.String()
}

func formatPHP(v float64) string {
	return fmt.Sprintf("%.0f", v)
}
