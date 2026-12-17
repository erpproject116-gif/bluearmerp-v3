package draftengine

import "testing"

func TestC1_DuplicateCustomerAsks(t *testing.T) {
	store := sampleStore()
	hits := ResolvePartners(store, 10, "SM Seaside", "customer")
	if len(hits) < 1 {
		t.Fatal("expected existing SM Seaside")
	}
	q, choices := DuplicatePartnerAsk("SM Seaside", hits)
	if q == "" || len(choices) == 0 {
		t.Fatalf("expected ask, got %q %+v", q, choices)
	}
}

func TestC2_FollowUpStillCreateRecordMode(t *testing.T) {
	spec, ok := LookupType("follow_up")
	if !ok || spec.ApproveMode != ApproveCreateRecord {
		t.Fatalf("follow_up must stay create-record: %+v", spec)
	}
}

func TestC3_JournalBalance(t *testing.T) {
	if JournalBalanced(100, 99.99) {
		t.Fatal("should be unbalanced")
	}
	if !JournalBalanced(100.00, 100.00) {
		t.Fatal("should balance")
	}
}

func TestC5_PostedChangeRefusal(t *testing.T) {
	r := RefusePostedChange("invoice")
	if r.Code != "refuse_posted_change" {
		t.Fatalf("%+v", r)
	}
	if !IsChangeRequest("change qty on Q-0012 to 10") {
		t.Fatal("expected change request")
	}
}

func TestC6_RefusalGroups(t *testing.T) {
	cases := []string{
		"run payroll for this cutoff",
		"add employee Juan dela Cruz, salary 25k",
		"open a POS sale for 2 coffees",
		"delete quotation Q-0012",
	}
	for _, q := range cases {
		if r, ok := RefusePayrollEmployeePOS(q); ok {
			if r.Message == "" {
				t.Fatalf("empty refusal for %q", q)
			}
			continue
		}
		if r, ok := RefuseDeletePostApprove(q); ok {
			if r.Message == "" {
				t.Fatalf("empty delete refusal for %q", q)
			}
			continue
		}
		t.Fatalf("expected refusal for %q", q)
	}
}

func TestC3b_RecurringPermissionNote(t *testing.T) {
	if RecurringExpensePermission != "finance.recurring_expenses_write" {
		t.Fatal(RecurringExpensePermission)
	}
	if WhoLosesAccessPlaceholder == "" {
		t.Fatal("need who-loses-access note for John")
	}
}
