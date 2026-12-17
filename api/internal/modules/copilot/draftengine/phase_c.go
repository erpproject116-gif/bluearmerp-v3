package draftengine

import "strings"

// DuplicatePartnerAsk is used when creating a customer/supplier that already exists.
func DuplicatePartnerAsk(name string, hits []PartnerHit) (string, []PendingChoice) {
	if len(hits) == 0 {
		return "", nil
	}
	qb := QuestionBuilder{}
	q, choices := qb.BuildPartnerQuestion(hits)
	return "I already found " + name + ". " + q + " Or say 'new' to create another.", choices
}

// JournalBalanced returns false when debit != credit (2-decimal money).
func JournalBalanced(debits, credits float64) bool {
	diff := debits - credits
	if diff < 0 {
		diff = -diff
	}
	return diff < 0.005
}

// RefusePostedChange explains that posted docs need a reversing document.
func RefusePostedChange(docLabel string) Refusal {
	return Refusal{
		Message: "I can't change a posted " + docLabel + ". Open it and use a credit note, return, or debit memo instead.",
		Code:    "refuse_posted_change",
	}
}

// RecurringExpensePermission is the module permission to use after C.3b.
const RecurringExpensePermission = "finance.recurring_expenses_write"

// LegacyRecurringExpensePermission is what Baiko Approve still checks today.
const LegacyRecurringExpensePermission = "finance.contract_write"

// WhoLosesAccessPlaceholder documents C.3b — Cursor must list real roles before switching.
const WhoLosesAccessPlaceholder = "Unknown until John runs a role report for finance.contract_write vs finance.recurring_expenses_write."

// IsChangeRequest detects "change qty on Q-0012" style asks.
func IsChangeRequest(query string) bool {
	lower := strings.ToLower(query)
	return strings.Contains(lower, "change ") && (strings.Contains(lower, " on ") || strings.Contains(lower, "qty"))
}
