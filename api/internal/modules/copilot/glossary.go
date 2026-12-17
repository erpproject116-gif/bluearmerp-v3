package copilot

import (
	_ "embed"
	"encoding/json"
	"strings"
)

//go:embed glossary/taglish_v1.json
var glossaryJSON []byte

type glossaryFile struct {
	Version string `json:"version"`
	Terms   []struct {
		Term  string `json:"term"`
		Means string `json:"means"`
	} `json:"terms"`
}

// GlossaryVersion is the pinned glossary id recorded on runs when used.
const GlossaryVersion = "baiko-glossary-v1"

// GlossaryPromptBlock returns a compact glossary hint for the system prompt.
func GlossaryPromptBlock() string {
	var f glossaryFile
	if err := json.Unmarshal(glossaryJSON, &f); err != nil || len(f.Terms) == 0 {
		return ""
	}
	var b strings.Builder
	b.WriteString("Taglish glossary (hint only):\n")
	for i, t := range f.Terms {
		if i >= 80 {
			break
		}
		b.WriteString("- ")
		b.WriteString(t.Term)
		b.WriteString(" → ")
		b.WriteString(t.Means)
		b.WriteByte('\n')
	}
	return b.String()
}

// GlossaryTermCount is for tests / PREFLIGHT.
func GlossaryTermCount() int {
	var f glossaryFile
	_ = json.Unmarshal(glossaryJSON, &f)
	return len(f.Terms)
}
