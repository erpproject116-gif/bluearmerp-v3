package evals

// Case is one Baiko eval row (P1.13).
type Case struct {
	ID          string         `json:"id"`
	Lang        string         `json:"lang"` // en | tl | taglish
	Query       string         `json:"query"`
	PageContext map[string]any `json:"page_context,omitempty"`
	Expect      Expect         `json:"expect"`
}

// Expect describes deterministic checks against fake DashScope / local heuristics.
type Expect struct {
	Tools     []string `json:"tools,omitempty"`
	Facts     []string `json:"facts,omitempty"`
	Refuse    bool     `json:"refuse,omitempty"`
	Clarify   bool     `json:"clarify,omitempty"`
	DraftType string   `json:"draft_type,omitempty"`
	Intent    string   `json:"intent,omitempty"` // docs | ops | action
}
