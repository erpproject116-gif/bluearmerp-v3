package agent

import "time"

// Budgets limits one agent run (P1.3 / COST-PLAN).
type Budgets struct {
	MaxSteps     int
	MaxTokens    int
	StepTimeout  time.Duration
	TotalTimeout time.Duration
}

// DefaultBudgets is 4 steps, ~12k tokens, 25s/step, 60s total.
func DefaultBudgets() Budgets {
	return Budgets{
		MaxSteps:     4,
		MaxTokens:    12_000,
		StepTimeout:  25 * time.Second,
		TotalTimeout: 60 * time.Second,
	}
}

// MultiStepBudgets raises the step cap to 6 for multi-step / draft questions.
func MultiStepBudgets() Budgets {
	b := DefaultBudgets()
	b.MaxSteps = 6
	return b
}

// StopReason explains why the loop ended.
type StopReason string

const (
	StopOK     StopReason = "ok"
	StopSteps  StopReason = "steps"
	StopTokens StopReason = "tokens"
	StopTime   StopReason = "time"
	StopError  StopReason = "error"
)

// PartialNotice is shown when a budget stops the run early.
const PartialNotice = "I stopped early so we stay within time and cost limits. Here is what I have so far."
