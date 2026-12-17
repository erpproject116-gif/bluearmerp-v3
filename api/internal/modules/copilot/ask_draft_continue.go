package copilot

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/copilot/draftengine"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/helpassistant"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

// continueEngineDraft advances a collecting draft after a pick or free-text answer.
// Updates the same draft row (no second pending row).
func continueEngineDraft(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, body askBody, pathname, userQuery string, d *storedDraft, payload map[string]any) askResult {
	typeKey := strAny(payload["type_key"])
	if typeKey == "" {
		typeKey = payloadToPending(payload).TypeKey
	}
	note := strAny(payload["note"])
	if note == "" {
		note = userQuery
	}
	spec, ok := draftengine.LookupType(typeKey)
	if !ok {
		msg := "I don't know how to prepare that yet."
		sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, userQuery, msg, nil, "", llm.Usage{}, body.Attachments...)
		return askResult{Mode: "draft", Message: msg, UsedAI: false, SessionID: sid}
	}

	now := time.Now().In(draftengine.ManilaLocation())
	extracted, extractErr := draftengine.ExtractDraftFields(draftengine.HeuristicFiller{}, typeKey, note, now)
	if extractErr != nil {
		extracted = draftengine.ExtractResult{}
	}

	// Apply free-text qty when the pending question was quantity.
	if q := strAny(payload["pending_question"]); strings.Contains(strings.ToLower(q), "how many") {
		if qty, ok := draftengine.ParseQty(userQuery); ok && qty > 0 {
			payload["qty"] = qty
		}
	}

	kind := partnerKindForType(typeKey)
	needsPartner := kind != "" && typeKey != "purchase_request"
	var partnerID int64
	var partnerName string
	if id := anyToInt64(payload["partner_id"]); id > 0 {
		partnerID = id
		partnerName = strAny(payload["partner_name"])
	}

	if needsPartner && partnerID == 0 {
		partnerText := strAny(payload["partner_text"])
		if partnerText == "" {
			partnerText = extracted.Fields.CustomerText
			if partnerText == "" {
				partnerText = extracted.Fields.SupplierText
			}
		}
		if strings.TrimSpace(partnerText) == "" {
			q := "Which customer?"
			if kind == "vendor" {
				q = "Which supplier?"
			}
			return persistCollectingUpdate(ctx, pool, tu, body, pathname, userQuery, d, payload, typeKey, q, nil)
		}
		searchKind := kind
		if searchKind == "" {
			searchKind = "customer"
		}
		hits := searchPartners(ctx, pool, tu.TenantID, partnerText, searchKind, 5)
		if len(hits) == 0 {
			msg := "I couldn't find a " + searchKind + " named \"" + partnerText + "\" in this company."
			sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, userQuery, msg, nil, "", llm.Usage{}, body.Attachments...)
			_ = updateEngineDraftPayload(ctx, pool, tu, d.ID, payload, draftengine.StageCollecting, msg)
			return askResult{
				Mode: "draft", Message: msg, UsedAI: false, SessionID: sid,
				PendingDraft: pendingHint(typeKey, string(draftengine.StageCollecting)),
			}
		}
		if len(hits) > 1 {
			ph := make([]draftengine.PartnerHit, 0, len(hits))
			for _, e := range hits {
				ph = append(ph, draftengine.PartnerHit{ID: e.ID, Name: e.Label, Kind: searchKind, TenantID: tu.TenantID})
			}
			qb := draftengine.QuestionBuilder{}
			question, choices := qb.BuildPartnerQuestion(ph)
			return persistCollectingUpdate(ctx, pool, tu, body, pathname, userQuery, d, payload, typeKey, question, choices)
		}
		partnerID = hits[0].ID
		partnerName = hits[0].Label
		payload["partner_id"] = partnerID
		payload["partner_name"] = partnerName
		delete(payload, "partner_text")
	}

	itemText := ""
	var qty float64
	if len(extracted.Fields.Lines) > 0 {
		itemText = extracted.Fields.Lines[0].ItemText
		if extracted.Fields.Lines[0].Qty != nil {
			qty = *extracted.Fields.Lines[0].Qty
		}
	}
	if v := anyToFloat(payload["qty"]); v > 0 {
		qty = v
	}
	var itemID int64
	var itemCode, itemName string
	if id := anyToInt64(payload["item_id"]); id > 0 {
		itemID = id
		itemCode = strAny(payload["item_code"])
		itemName = strAny(payload["item_name"])
	}
	if itemID == 0 && strings.TrimSpace(itemText) != "" {
		itemHits := searchItems(ctx, pool, tu.TenantID, strings.TrimSuffix(itemText, "s"), 5)
		if len(itemHits) == 0 {
			itemHits = searchItems(ctx, pool, tu.TenantID, itemText, 5)
		}
		if len(itemHits) == 0 {
			msg := "I couldn't find an item called \"" + itemText + "\". Did you mean something else?"
			sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, userQuery, msg, nil, "", llm.Usage{}, body.Attachments...)
			return askResult{
				Mode: "draft", Message: msg, UsedAI: false, SessionID: sid,
				PendingDraft: pendingHint(typeKey, string(draftengine.StageCollecting)),
			}
		}
		if len(itemHits) > 1 {
			choices := make([]draftengine.PendingChoice, 0, len(itemHits))
			for i, it := range itemHits {
				if i >= 5 {
					break
				}
				choices = append(choices, draftengine.PendingChoice{
					Token: fmt.Sprintf("c:%d", i+1), Label: it.Label, RefID: it.ID, RefKind: "item",
				})
			}
			return persistCollectingUpdate(ctx, pool, tu, body, pathname, userQuery, d, payload, typeKey, "Which item?", choices)
		}
		itemID = itemHits[0].ID
		itemCode = itemHits[0].Code
		itemName = itemHits[0].Label
		payload["item_id"] = itemID
		payload["item_code"] = itemCode
		payload["item_name"] = itemName
	}
	if itemID > 0 && qty <= 0 && itemText != "" {
		return persistCollectingUpdate(ctx, pool, tu, body, pathname, userQuery, d, payload, typeKey, "How many?", nil)
	}
	if itemID > 0 && qty <= 0 {
		qty = 1
	}

	payload["type_key"] = typeKey
	payload["note"] = note
	payload["pending_question"] = ""
	payload["choices"] = []any{}
	fields := map[string]draftengine.SourcedValue{}
	if partnerID > 0 {
		payload["partner_id"] = partnerID
		payload["partner_name"] = partnerName
		fields["customer"] = draftengine.SourcedValue{Value: partnerID, Label: partnerName, Source: draftengine.SourceUserPicked}
	}
	var lines []map[string]draftengine.SourcedValue
	if itemID > 0 {
		payload["lines"] = []any{map[string]any{
			"item_id": itemID, "item_code": itemCode, "item_name": itemName, "qty": qty,
		}}
		payload["item_id"] = itemID
		payload["item_name"] = itemName
		payload["qty"] = qty
		lines = append(lines, map[string]draftengine.SourcedValue{
			"item": {Value: itemID, Label: itemName, Source: draftengine.SourceUserPicked},
			"qty":  {Value: qty, Label: fmt.Sprintf("%.0f", qty), Source: draftengine.SourceUserSaid},
		})
	}
	if extracted.ParsedDateOK {
		payload["delivery_date"] = extracted.ParsedDate.Format("2006-01-02")
		fields["delivery_date"] = draftengine.SourcedValue{
			Value: extracted.ParsedDate.Format("2006-01-02"), Label: extracted.ParsedDate.Format("2006-01-02"), Source: draftengine.SourceUserSaid,
		}
	}
	// Spec: confirmation summary before the ready card — wait for "ok".
	payload["stage"] = string(draftengine.StageConfirming)
	confirmMsg := draftengine.ConfirmationSummary(fields, lines)
	if confirmMsg == "" || strings.TrimSpace(confirmMsg) == "Please check:\nReply ok to prepare the draft, or tell me what to change." {
		confirmMsg = spec.Label + " draft is ready to check. Reply ok to prepare the card, or cancel to drop it."
	}
	_ = updateEngineDraftPayload(ctx, pool, tu, d.ID, payload, draftengine.StageConfirming, confirmMsg)
	sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, userQuery, confirmMsg, nil, "", llm.Usage{}, body.Attachments...)
	return askResult{
		Mode: "draft", Message: confirmMsg, UsedAI: false, SessionID: sid,
		PendingDraft: pendingHint(typeKey, string(draftengine.StageConfirming)),
		Steps:        []askStepEvent{{Kind: "notice", Label: "draft_turn"}, {Kind: "answer", Label: "confirm"}},
	}
}

func persistCollectingUpdate(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, body askBody, pathname, userQuery string, d *storedDraft, payload map[string]any, typeKey, question string, choices []draftengine.PendingChoice) askResult {
	payload["stage"] = string(draftengine.StageCollecting)
	payload["type_key"] = typeKey
	payload["pending_question"] = question
	payload["question_count"] = anyToInt(payload["question_count"]) + 1
	ch := make([]any, 0, len(choices))
	labels := make([]string, 0, len(choices))
	for _, c := range choices {
		ch = append(ch, map[string]any{
			"token": c.Token, "label": c.Label, "detail": c.Detail,
			"ref_id": c.RefID, "ref_kind": c.RefKind,
		})
		label := c.Label
		if c.Detail != "" {
			label = c.Label + " — " + c.Detail
		}
		labels = append(labels, label)
	}
	payload["choices"] = ch
	_ = updateEngineDraftPayload(ctx, pool, tu, d.ID, payload, draftengine.StageCollecting, question)
	sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, userQuery, question, nil, "", llm.Usage{}, body.Attachments...)
	return askResult{
		Mode: "draft", Message: question, UsedAI: false, SessionID: sid,
		Clarify:      &ClarifyPayload{Question: question, Choices: labels},
		PendingDraft: pendingHint(typeKey, string(draftengine.StageCollecting)),
		Steps:        []askStepEvent{{Kind: "notice", Label: "draft_turn"}, {Kind: "answer", Label: "clarify"}},
	}
}

func strAny(v any) string {
	if s, ok := v.(string); ok {
		return s
	}
	return ""
}

func anyToFloat(v any) float64 {
	switch n := v.(type) {
	case float64:
		return n
	case float32:
		return float64(n)
	case int:
		return float64(n)
	case int64:
		return float64(n)
	default:
		return 0
	}
}
