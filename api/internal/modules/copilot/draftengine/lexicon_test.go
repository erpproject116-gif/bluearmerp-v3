package draftengine

import "testing"

func TestLexiconV1LoadsAndCoversRegistry(t *testing.T) {
	lex, err := LoadLexiconV1()
	if err != nil {
		t.Fatal(err)
	}
	if len(lex.CreateVerbs) < 3 {
		t.Fatalf("expected create verbs, got %d", len(lex.CreateVerbs))
	}
	if len(lex.GuardWords) < 3 {
		t.Fatalf("expected guard words, got %d", len(lex.GuardWords))
	}
	for _, id := range RegistryTypeIDs() {
		spec, ok := lex.Types[id]
		if !ok {
			t.Fatalf("registry type %q missing from lexicon", id)
		}
		if len(spec.Nouns) < 3 {
			t.Fatalf("registry type %q needs ≥3 nouns, got %d", id, len(spec.Nouns))
		}
	}
}
