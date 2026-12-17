package ledger

import "testing"

func TestPostingLineCarriesOptionalDeptID(t *testing.T) {
	dept := int64(7)
	ln := PostingLine{AccountCode: "5210", Debit: 100, DeptID: &dept, Remarks: "Payroll salaries"}
	if ln.DeptID == nil || *ln.DeptID != 7 {
		t.Fatalf("DeptID not preserved: %+v", ln)
	}
	blank := PostingLine{AccountCode: "2120", Credit: 100}
	if blank.DeptID != nil {
		t.Fatalf("omitted DeptID must stay nil")
	}
}
