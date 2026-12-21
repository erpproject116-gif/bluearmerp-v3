package crm

import (
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

func TestPipelineStageKeyRegex(t *testing.T) {
	ok := []string{"new", "follow_up", "a1"}
	bad := []string{"", "New", "1x", "has-dash", " spaced"}
	for _, k := range ok {
		if !stageKeyRe.MatchString(k) {
			t.Fatalf("expected ok key %q", k)
		}
	}
	for _, k := range bad {
		if stageKeyRe.MatchString(k) {
			t.Fatalf("expected bad key %q", k)
		}
	}
}

func TestLeadOppValidateAgainstStages(t *testing.T) {
	_, thisFile, _, ok := runtime.Caller(0)
	if !ok {
		t.Fatal("runtime.Caller failed")
	}
	src, err := os.ReadFile(filepath.Join(filepath.Dir(thisFile), "leads.go"))
	if err != nil {
		t.Fatal(err)
	}
	text := string(src)
	if !strings.Contains(text, `assertActiveStage(r.Context(), pool, tu.TenantID, "lead"`) {
		t.Fatal("lead writes must validate against pipeline stages")
	}
	if !strings.Contains(text, `assertActiveStage(r.Context(), pool, tu.TenantID, "opportunity"`) {
		t.Fatal("opportunity writes must validate against pipeline stages")
	}
}
