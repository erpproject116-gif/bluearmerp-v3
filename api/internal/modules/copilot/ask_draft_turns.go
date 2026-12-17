package copilot

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/copilot/draftengine"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/helpassistant"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

// loadLatestEnginePendingDraft returns the newest pending engine draft for this session (collecting/confirming/ready).
func loadLatestEnginePendingDraft(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, sessionID *int64) (*storedDraft, error) {
	if pool == nil || sessionID == nil || *sessionID <= 0 {
		return nil, errDraftNotFound
	}
	var d storedDraft
	var payload []byte
	var evidence []byte
	err := pool.QueryRow(ctx, `
		select id::text, tenant_id, user_id, session_id, run_id, draft_type, payload, summary, reason,
		  evidence, coalesce(required_permission, ''), status, idempotency_key, result, expires_at
		from public.copilot_action_drafts
		where tenant_id = $1 and user_id = $2 and session_id = $3 and status = 'pending'
		  and coalesce(payload->>'stage','') in ('collecting','confirming','ready')
		order by created_at desc
		limit 1`,
		tu.TenantID, tu.AppUserID, *sessionID,
	).Scan(
		&d.ID, &d.TenantID, &d.UserID, &d.SessionID, &d.RunID, &d.DraftType, &payload, &d.Summary, &d.Reason,
		&evidence, &d.RequiredPermission, &d.Status, &d.IdempotencyKey, &d.Result, &d.ExpiresAt,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, errDraftNotFound
		}
		return nil, err
	}
	_ = json.Unmarshal(payload, &d.Payload)
	if d.Payload == nil {
		d.Payload = map[string]any{}
	}
	d.Evidence = evidence
	return &d, nil
}

func payloadToPending(p map[string]any) draftengine.PendingPayload {
	out := draftengine.PendingPayload{Fields: map[string]draftengine.SourcedValue{}}
	if p == nil {
		return out
	}
	if s, ok := p["stage"].(string); ok {
		out.Stage = draftengine.DraftStage(s)
	}
	if s, ok := p["type_key"].(string); ok {
		out.TypeKey = s
	}
	if s, ok := p["pending_question"].(string); ok {
		out.PendingQuestion = s
	}
	out.QuestionCount = anyToInt(p["question_count"])
	switch raw := p["choices"].(type) {
	case []any:
		for _, c := range raw {
			m, ok := c.(map[string]any)
			if !ok {
				continue
			}
			out.Choices = append(out.Choices, draftengine.PendingChoice{
				Token: strMap(m, "token"), Label: strMap(m, "label"), Detail: strMap(m, "detail"),
				RefID: anyToInt64(m["ref_id"]), RefKind: strMap(m, "ref_kind"),
			})
		}
	}
	switch raw := p["answers"].(type) {
	case []any:
		for _, a := range raw {
			if s, ok := a.(string); ok {
				out.Answers = append(out.Answers, s)
			}
		}
	case []string:
		out.Answers = append(out.Answers, raw...)
	}
	return out
}

func strMap(m map[string]any, k string) string {
	if s, ok := m[k].(string); ok {
		return s
	}
	return ""
}

func anyToInt(v any) int {
	switch n := v.(type) {
	case float64:
		return int(n)
	case int:
		return n
	case int64:
		return int(n)
	case json.Number:
		i, _ := n.Int64()
		return int(i)
	default:
		return 0
	}
}

func anyToInt64(v any) int64 {
	switch n := v.(type) {
	case float64:
		return int64(n)
	case int:
		return int64(n)
	case int64:
		return n
	case json.Number:
		i, _ := n.Int64()
		return i
	default:
		return 0
	}
}

func pendingToPayload(base map[string]any, p draftengine.PendingPayload) map[string]any {
	if base == nil {
		base = map[string]any{}
	}
	base["stage"] = string(p.Stage)
	base["type_key"] = p.TypeKey
	base["pending_question"] = p.PendingQuestion
	base["question_count"] = p.QuestionCount
	base["answers"] = p.Answers
	choices := make([]any, 0, len(p.Choices))
	for _, c := range p.Choices {
		choices = append(choices, map[string]any{
			"token": c.Token, "label": c.Label, "detail": c.Detail,
			"ref_id": c.RefID, "ref_kind": c.RefKind,
		})
	}
	base["choices"] = choices
	return base
}

func updateEngineDraftPayload(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, draftID string, payload map[string]any, stage draftengine.DraftStage, summary string) error {
	ttlSecs := int64(draftengine.ExpiryForStage(stage).Seconds())
	payloadJSON, _ := json.Marshal(payload)
	_, err := pool.Exec(ctx, `
		update public.copilot_action_drafts
		set payload = $4::jsonb, summary = coalesce(nullif($5,''), summary),
		    expires_at = now() + ($6::bigint * interval '1 second')
		where id = $1::uuid and tenant_id = $2 and user_id = $3 and status = 'pending'`,
		draftID, tu.TenantID, tu.AppUserID, string(payloadJSON), summary, ttlSecs,
	)
	return err
}

// tryAskDraftTurn handles a follow-up message when a collecting/confirming/ready engine draft is pending.
// Returns ok=false when there is no pending engine draft for the session.
func tryAskDraftTurn(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, query, pathname string, body askBody) (askResult, bool) {
	d, err := loadLatestEnginePendingDraft(ctx, pool, tu, body.SessionID)
	if err != nil || d == nil {
		return askResult{}, false
	}
	pending := payloadToPending(d.Payload)
	if pending.Stage == "" || pending.Stage == draftengine.StageReady {
		// Ready drafts wait for Approve/Deny UI — do not consume unrelated asks unless cancel.
		lower := strings.ToLower(strings.TrimSpace(query))
		if lower != "cancel" && lower != "wag na" && lower != "huwag na" {
			return askResult{}, false
		}
	}
	now := time.Now().In(draftengine.ManilaLocation())
	turn := draftengine.HandleTurn(pending, query, now, d.ExpiresAt)

	// Free-text answer while collecting with no chips (e.g. "Which customer?").
	if !turn.Expired && turn.Kind == draftengine.TurnUnrelated &&
		pending.Stage == draftengine.StageCollecting && len(pending.Choices) == 0 {
		pending.Answers = append(pending.Answers, strings.TrimSpace(query))
		pending.QuestionCount++
		pending.PendingQuestion = ""
		pending.Stage = draftengine.StageConfirming
		turn = draftengine.TurnResult{
			Kind:    draftengine.TurnChange,
			Payload: pending,
			Message: "Got it. Reply ok to prepare the draft, or cancel to drop it.",
		}
	}

	if turn.Expired {
		_, _ = pool.Exec(ctx, `
			update public.copilot_action_drafts set status = 'expired', decided_at = now()
			where id = $1::uuid and tenant_id = $2 and status = 'pending'`, d.ID, tu.TenantID)
		sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, turn.Message, nil, "", llm.Usage{}, body.Attachments...)
		return askResult{Mode: "draft", Message: turn.Message, UsedAI: false, SessionID: sid}, true
	}
	if turn.Kind == draftengine.TurnCancel {
		_ = markDraftDenied(ctx, pool, tu, d.ID)
		sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, turn.Message, nil, "", llm.Usage{}, body.Attachments...)
		return askResult{Mode: "draft", Message: turn.Message, UsedAI: false, SessionID: sid}, true
	}
	if turn.Kind == draftengine.TurnUnrelated {
		sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, turn.Message, nil, "", llm.Usage{}, body.Attachments...)
		return askResult{
			Mode: "draft", Message: turn.Message, UsedAI: false, SessionID: sid,
			PendingDraft: pendingHint(pending.TypeKey, string(pending.Stage)),
		}, true
	}

	newPayload := pendingToPayload(d.Payload, turn.Payload)
	if turn.PickedChoice != nil && turn.PickedChoice.RefKind == "partner" && turn.PickedChoice.RefID > 0 {
		newPayload["partner_id"] = turn.PickedChoice.RefID
		newPayload["partner_name"] = turn.PickedChoice.Label
	}
	if turn.PickedChoice != nil && turn.PickedChoice.RefKind == "item" && turn.PickedChoice.RefID > 0 {
		newPayload["item_id"] = turn.PickedChoice.RefID
		newPayload["item_name"] = turn.PickedChoice.Label
	}
	if turn.Kind == draftengine.TurnChange && len(turn.Payload.Answers) > 0 {
		last := turn.Payload.Answers[len(turn.Payload.Answers)-1]
		if _, has := newPayload["partner_id"]; !has && last != "" {
			newPayload["partner_text"] = last
		}
	}
	summary := d.Summary
	if turn.Kind == draftengine.TurnOK {
		summary = turn.Message
		newPayload["stage"] = string(draftengine.StageReady)
		turn.Payload.Stage = draftengine.StageReady
	}
	_ = updateEngineDraftPayload(ctx, pool, tu, d.ID, newPayload, turn.Payload.Stage, summary)

	var clarify *ClarifyPayload
	if turn.Payload.PendingQuestion != "" && len(turn.Payload.Choices) > 0 {
		labels := make([]string, 0, len(turn.Payload.Choices))
		for _, c := range turn.Payload.Choices {
			label := c.Label
			if c.Detail != "" {
				label = c.Label + " — " + c.Detail
			}
			labels = append(labels, label)
		}
		clarify = &ClarifyPayload{Question: turn.Payload.PendingQuestion, Choices: labels}
	}

	var draft *actionDraft
	if turn.Payload.Stage == draftengine.StageReady {
		ad := draftToAction(d)
		ad.Payload = newPayload
		ad.Summary = summary
		ad.DraftID = d.ID
		ad.Reason = "Prepared from your answers. Approve opens the form; nothing is saved until you save."
		draft = &ad
	}

	sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, turn.Message, nil, "", llm.Usage{}, body.Attachments...)
	res := askResult{
		Mode: "draft", Message: turn.Message, UsedAI: false, SessionID: sid,
		Clarify: clarify, ActionDraft: draft,
		Steps: []askStepEvent{{Kind: "notice", Label: "draft_turn"}, {Kind: "answer", Label: string(turn.Kind)}},
	}
	if turn.Payload.Stage == draftengine.StageCollecting || turn.Payload.Stage == draftengine.StageConfirming {
		res.PendingDraft = pendingHint(turn.Payload.TypeKey, string(turn.Payload.Stage))
	}
	return res, true
}

func pendingHint(typeKey, stage string) *pendingDraftHint {
	if typeKey == "" {
		typeKey = "draft"
	}
	label := strings.ReplaceAll(typeKey, "_", " ")
	st := stage
	if st == "" {
		st = string(draftengine.StageCollecting)
	}
	return &pendingDraftHint{TypeKey: typeKey, TypeLabel: label, Stage: st}
}

// storeCollectingDraft persists a clarifying draft so the next message can continue.
func storeCollectingDraft(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, sessionID *int64, typeKey, question string, choices []draftengine.PendingChoice, note string) (string, error) {
	payload := map[string]any{
		"stage":            string(draftengine.StageCollecting),
		"type_key":         typeKey,
		"pending_question": question,
		"note":             note,
		"question_count":   1,
	}
	ch := make([]any, 0, len(choices))
	for _, c := range choices {
		ch = append(ch, map[string]any{
			"token": c.Token, "label": c.Label, "detail": c.Detail,
			"ref_id": c.RefID, "ref_kind": c.RefKind,
		})
	}
	payload["choices"] = ch
	draft := actionDraft{
		Type:    openDraftType(typeKey),
		Summary: question,
		Payload: payload,
		Reason:  "Collecting details for " + typeKey,
	}
	id, err := StoreActionDraft(ctx, pool, tu, sessionID, draft, draft.Reason)
	if err != nil {
		return "", err
	}
	// Extend TTL to collecting window (2h).
	_ = updateEngineDraftPayload(ctx, pool, tu, id, payload, draftengine.StageCollecting, question)
	return id, nil
}
