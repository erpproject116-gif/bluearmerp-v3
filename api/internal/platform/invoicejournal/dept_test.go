package invoicejournal

import "testing"

func TestLineCarriesOptionalDeptID(t *testing.T) {
	dept := int64(42)
	withDept := Line{AccountID: 1, Debit: 10, DeptID: &dept}
	without := Line{AccountID: 2, Credit: 10}
	if withDept.DeptID == nil || *withDept.DeptID != 42 {
		t.Fatalf("DeptID not preserved on line: %+v", withDept)
	}
	if without.DeptID != nil {
		t.Fatalf("omitted DeptID must stay nil, got %v", without.DeptID)
	}
	if !LinesBalanced([]Line{withDept, without}) {
		t.Fatal("dept tagging must not affect balance check")
	}
}
