package aibudget

import "errors"

var (
	ErrCompanyDayTokens = errors.New("company daily token budget reached")
	ErrUserDayTokens    = errors.New("user daily token budget reached")
	ErrMonthPeso        = errors.New("company monthly peso budget reached")
	ErrBudgetCheck      = errors.New("budget check failed")
)