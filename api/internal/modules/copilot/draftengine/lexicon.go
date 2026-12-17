package draftengine

import (
	_ "embed"
	"encoding/json"
	"fmt"
)

//go:embed lexicon_v1.json
var lexiconJSON []byte

type lexiconFile struct {
	Version     int                       `json:"version"`
	Status      string                    `json:"status"`
	CreateVerbs []string                  `json:"create_verbs"`
	GuardWords  []string                  `json:"guard_words"`
	Types       map[string]lexiconTypeSpec `json:"types"`
}

type lexiconTypeSpec struct {
	Nouns []string `json:"nouns"`
	Typos []string `json:"typos"`
}

// LoadLexiconV1 parses the embedded lexicon draft.
func LoadLexiconV1() (lexiconFile, error) {
	var out lexiconFile
	if err := json.Unmarshal(lexiconJSON, &out); err != nil {
		return lexiconFile{}, fmt.Errorf("lexicon_v1: %w", err)
	}
	if out.Version < 1 || len(out.Types) == 0 {
		return lexiconFile{}, fmt.Errorf("lexicon_v1: empty or invalid")
	}
	return out, nil
}
