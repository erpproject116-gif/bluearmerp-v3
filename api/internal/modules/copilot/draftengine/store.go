package draftengine

import "time"

// DraftStage is stored in copilot_action_drafts.payload.stage.
type DraftStage string

const (
	StageCollecting DraftStage = "collecting"
	StageConfirming DraftStage = "confirming"
	StageReady      DraftStage = "ready"
)

const (
	CollectingTTL = 2 * time.Hour
	ReadyTTL      = 30 * time.Minute
)

// PendingChoice is one chip option (opaque token → id server-side).
type PendingChoice struct {
	Token   string `json:"token"`
	Label   string `json:"label"`
	Detail  string `json:"detail,omitempty"`
	RefID   int64  `json:"ref_id,omitempty"`
	RefKind string `json:"ref_kind,omitempty"`
}

// PendingPayload is the JSON shape living in copilot_action_drafts.payload.
type PendingPayload struct {
	Stage           DraftStage               `json:"stage"`
	TypeKey         string                   `json:"type_key"`
	Fields          map[string]SourcedValue  `json:"fields,omitempty"`
	Lines           []map[string]SourcedValue `json:"lines,omitempty"`
	PendingQuestion string                   `json:"pending_question,omitempty"`
	Choices         []PendingChoice          `json:"choices,omitempty"`
	QuestionCount   int                      `json:"question_count,omitempty"`
	Answers         []string                 `json:"answers,omitempty"` // for rebuild after expiry
}

// ExpiryForStage returns expires_at duration from now.
func ExpiryForStage(stage DraftStage) time.Duration {
	if stage == StageReady {
		return ReadyTTL
	}
	return CollectingTTL
}

// CanApprove is true only when stage is ready (and caller also checks expiry).
func CanApprove(stage DraftStage) bool {
	return stage == StageReady
}
