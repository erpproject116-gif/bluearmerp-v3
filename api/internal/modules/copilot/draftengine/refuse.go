package draftengine

import "strings"

// Refusal is a plain-language refuse with optional deep link.
type Refusal struct {
	Message string
	Href    string
	Code    string
}

// RefusePayrollEmployeePOS covers John's decision 3.
func RefusePayrollEmployeePOS(query string) (Refusal, bool) {
	lower := strings.ToLower(query)
	switch {
	case strings.Contains(lower, "payroll"):
		return Refusal{
			Message: "I can't prepare payroll runs. Open Payroll runs to do it.",
			Href:    "/app/hr/payroll-runs",
			Code:    "refuse_payroll",
		}, true
	case strings.Contains(lower, "employee") || strings.Contains(lower, "sweldo") || strings.Contains(lower, "salary"):
		return Refusal{
			Message: "I can't prepare employee records here. Open Employees to do it.",
			Href:    "/app/hr/employees",
			Code:    "refuse_employee",
		}, true
	case strings.Contains(lower, "pos ") || strings.HasPrefix(lower, "pos") || strings.Contains(lower, "point of sale"):
		return Refusal{
			Message: "I can't prepare POS sales. Open POS to do it at the counter.",
			Href:    "/app/pos",
			Code:    "refuse_pos",
		}, true
	}
	return Refusal{}, false
}

// RefuseDeletePostApprove never allows those verbs via draft.
func RefuseDeletePostApprove(query string) (Refusal, bool) {
	lower := strings.ToLower(query)
	if strings.Contains(lower, "delete ") || strings.HasPrefix(lower, "delete") {
		return Refusal{Message: "I can't delete documents. Open the record to cancel it there.", Code: "refuse_delete"}, true
	}
	if strings.Contains(lower, "post it now") || strings.Contains(lower, "post now") {
		return Refusal{}, false // still draft; card explains prefill-only
	}
	return Refusal{}, false
}

// NoPermissionMessage is the standard write refusal.
func NoPermissionMessage(label string) string {
	return "You don't have permission to create " + strings.ToLower(label) + ". Ask your admin for write access."
}
