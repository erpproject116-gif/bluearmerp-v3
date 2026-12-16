package copilot

import "testing"

func TestGlossaryV1HasAtLeast60Terms(t *testing.T) {
	n := GlossaryTermCount()
	if n < 60 {
		t.Fatalf("P1.8 glossary want ≥60 terms, got %d", n)
	}
	if GlossaryPromptBlock() == "" {
		t.Fatal("empty glossary prompt block")
	}
}
