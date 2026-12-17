package draftengine

import (
	"testing"
	"time"
)

func TestApproveDraft_Checks(t *testing.T) {
	now := time.Date(2026, 12, 17, 12, 0, 0, 0, ManilaLocation())
	base := ApproveInput{
		Payload:         PendingPayload{Stage: StageReady, TypeKey: "quotation"},
		ExpiresAt:       now.Add(ReadyTTL),
		Now:             now,
		HasWritePerm:    true,
		ModuleOn:        true,
		PartnerStillOK:  true,
		LocationStillOK: true,
	}
	if out := ApproveDraft(base); !out.OK || out.SeedKind != "quotation" {
		t.Fatalf("want ok prefill, got %+v", out)
	}
	noPerm := base
	noPerm.HasWritePerm = false
	if out := ApproveDraft(noPerm); out.OK || out.Audit != "no_permission" {
		t.Fatalf("perm %+v", out)
	}
	exp := base
	exp.Now = now.Add(ReadyTTL + time.Minute)
	if out := ApproveDraft(exp); out.OK || out.Audit != "expired" {
		t.Fatalf("expired %+v", out)
	}
	branch := base
	branch.LocationStillOK = false
	if out := ApproveDraft(branch); out.OK || out.Audit != "branch_lost" {
		t.Fatalf("branch %+v", out)
	}
	notReady := base
	notReady.Payload.Stage = StageCollecting
	if out := ApproveDraft(notReady); out.OK {
		t.Fatal("must refuse non-ready")
	}
}

func TestRefusePayroll(t *testing.T) {
	r, ok := RefusePayrollEmployeePOS("run payroll for this cutoff")
	if !ok || r.Code != "refuse_payroll" {
		t.Fatalf("%+v ok=%v", r, ok)
	}
}
