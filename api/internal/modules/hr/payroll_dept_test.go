package hr

import (
	"math"
	"testing"
)

func TestPayrollSalaryExpenseLinesSplitsByDept(t *testing.T) {
	d1 := int64(10)
	d2 := int64(20)
	lines := payrollSalaryExpenseLines([]payrollDeptGross{
		{DeptID: &d1, Gross: 1000},
		{DeptID: &d2, Gross: 500},
		{DeptID: nil, Gross: 250},
	}, 1750)

	if len(lines) != 3 {
		t.Fatalf("got %d lines, want 3", len(lines))
	}
	var sum float64
	for _, ln := range lines {
		if ln.AccountCode != "5210" {
			t.Fatalf("account %s, want 5210", ln.AccountCode)
		}
		sum += ln.Debit
	}
	if math.Abs(sum-1750) > 0.0001 {
		t.Fatalf("sum debit %.4f, want 1750", sum)
	}
	if lines[0].DeptID == nil || *lines[0].DeptID != 10 {
		t.Fatalf("first dept = %v, want 10", lines[0].DeptID)
	}
	if lines[2].DeptID != nil {
		t.Fatalf("unassigned dept should be nil, got %v", lines[2].DeptID)
	}
}

func TestPayrollSalaryExpenseLinesFallback(t *testing.T) {
	lines := payrollSalaryExpenseLines(nil, 900)
	if len(lines) != 1 {
		t.Fatalf("got %d lines, want 1", len(lines))
	}
	if lines[0].DeptID != nil || lines[0].Debit != 900 {
		t.Fatalf("fallback line = %+v", lines[0])
	}
}

func TestPayrollSalaryExpenseLinesRoundingPatch(t *testing.T) {
	d1 := int64(1)
	lines := payrollSalaryExpenseLines([]payrollDeptGross{
		{DeptID: &d1, Gross: 100},
	}, 100.05)
	var sum float64
	for _, ln := range lines {
		sum += ln.Debit
	}
	if math.Abs(roundMoney(sum)-100.05) > 0.0001 {
		t.Fatalf("sum %.4f after rounding patch, want 100.05; lines=%+v", sum, lines)
	}
}
