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

// openDraftType maps engine type keys to existing doc-seed approve types.
func openDraftType(typeKey string) string {
	switch typeKey {
	case "quotation":
		return "open_quotation"
	case "sales_order":
		return "open_sales_order"
	case "sales_invoice":
		return "open_sales"
	case "purchase_request":
		return "open_purchase_request"
	case "purchase_order":
		return "open_purchase_order"
	default:
		return "open_" + typeKey
	}
}

func partnerKindForType(typeKey string) string {
	switch typeKey {
	case "purchase_order", "supplier_bill", "supplier_payment", "rfq":
		return "vendor"
	case "purchase_request":
		return "" // location-first; partner optional
	default:
		return "customer"
	}
}

// askDraftGate runs Phase A extract → resolve → ask or draft card (COPILOT_DRAFT_ENGINE=1).
func askDraftGate(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, query, pathname string, body askBody, gate draftengine.IntentResult) askResult {
	if r, ok := draftengine.RefusePayrollEmployeePOS(query); ok {
		return draftRefuseResult(ctx, pool, tu, body, pathname, query, r)
	}
	if r, ok := draftengine.RefuseDeletePostApprove(query); ok {
		return draftRefuseResult(ctx, pool, tu, body, pathname, query, r)
	}
	if draftengine.IsChangeRequest(query) {
		return draftRefuseResult(ctx, pool, tu, body, pathname, query, draftengine.RefusePostedChange("document"))
	}
	if !gate.Supported {
		msg := draftengine.NotSupportedYetMessage(gate.TypeKey)
		sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, msg, nil, "", llm.Usage{}, body.Attachments...)
		return askResult{Mode: "draft", Message: msg, UsedAI: false, SessionID: sid}
	}

	spec, ok := draftengine.LookupType(gate.TypeKey)
	if !ok {
		msg := "I don't know how to prepare that yet."
		sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, msg, nil, "", llm.Usage{}, body.Attachments...)
		return askResult{Mode: "draft", Message: msg, UsedAI: false, SessionID: sid}
	}
	if spec.WritePermission != "" && !tu.HasPermission(spec.WritePermission, auth.AccessWrite) {
		msg := draftengine.NoPermissionMessage(spec.Label)
		sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, msg, nil, "", llm.Usage{}, body.Attachments...)
		return askResult{Mode: "draft", Message: msg, UsedAI: false, SessionID: sid}
	}

	now := time.Now().In(draftengine.ManilaLocation())
	extracted, err := draftengine.ExtractDraftFields(draftengine.HeuristicFiller{}, gate.TypeKey, query, now)
	if err != nil {
		msg := "I couldn't read that request. Try again in plain words."
		sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, msg, nil, "", llm.Usage{}, body.Attachments...)
		return askResult{Mode: "draft", Message: msg, UsedAI: false, SessionID: sid}
	}
	if extracted.Ask != "" {
		sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, extracted.Ask, nil, "", llm.Usage{}, body.Attachments...)
		_, _ = storeCollectingDraft(ctx, pool, tu, sid, gate.TypeKey, extracted.Ask, nil, query)
		return askResult{
			Mode: "draft", Message: extracted.Ask, UsedAI: false, SessionID: sid,
			Clarify: &ClarifyPayload{Question: extracted.Ask, Choices: []string{}},
			PendingDraft: pendingHint(gate.TypeKey, string(draftengine.StageCollecting)),
		}
	}

	kind := partnerKindForType(gate.TypeKey)
	partnerText := extracted.Fields.CustomerText
	if partnerText == "" {
		partnerText = extracted.Fields.SupplierText
	}
	needsPartner := kind != "" || extracted.Fields.CustomerText != "" || extracted.Fields.SupplierText != ""
	if gate.TypeKey == "purchase_request" {
		needsPartner = false
	}

	var partnerHits []draftengine.PartnerHit
	if needsPartner {
		if strings.TrimSpace(partnerText) == "" {
			q := "Which customer?"
			if kind == "vendor" {
				q = "Which supplier?"
			}
			sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, q, nil, "", llm.Usage{}, body.Attachments...)
			_, _ = storeCollectingDraft(ctx, pool, tu, sid, gate.TypeKey, q, nil, query)
			return askResult{
				Mode: "draft", Message: q, UsedAI: false, SessionID: sid,
				Clarify: &ClarifyPayload{Question: q, Choices: []string{}},
				PendingDraft: pendingHint(gate.TypeKey, string(draftengine.StageCollecting)),
			}
		}
		searchKind := kind
		if searchKind == "" {
			searchKind = "customer"
		}
		for _, e := range searchPartners(ctx, pool, tu.TenantID, partnerText, searchKind, 5) {
			partnerHits = append(partnerHits, draftengine.PartnerHit{
				ID: e.ID, Name: e.Label, Kind: searchKind, TenantID: tu.TenantID,
			})
		}
		if len(partnerHits) == 0 {
			msg := "I couldn't find a " + searchKind + " named \"" + partnerText + "\" in this company."
			sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, msg, nil, "", llm.Usage{}, body.Attachments...)
			return askResult{Mode: "draft", Message: msg, UsedAI: false, SessionID: sid}
		}
		if len(partnerHits) > 1 {
			qb := draftengine.QuestionBuilder{}
			question, choices := qb.BuildPartnerQuestion(partnerHits)
			labels := make([]string, 0, len(choices))
			for _, c := range choices {
				label := c.Label
				if c.Detail != "" {
					label = c.Label + " — " + c.Detail
				}
				labels = append(labels, label)
			}
			sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, question, nil, "", llm.Usage{}, body.Attachments...)
			_, _ = storeCollectingDraft(ctx, pool, tu, sid, gate.TypeKey, question, choices, query)
			return askResult{
				Mode: "draft", Message: question, UsedAI: false, SessionID: sid,
				Clarify: &ClarifyPayload{Question: question, Choices: labels},
				PendingDraft: pendingHint(gate.TypeKey, string(draftengine.StageCollecting)),
			}
		}
	}

	itemText := ""
	var qty float64
	if len(extracted.Fields.Lines) > 0 {
		itemText = extracted.Fields.Lines[0].ItemText
		if extracted.Fields.Lines[0].Qty != nil {
			qty = *extracted.Fields.Lines[0].Qty
		}
	}
	var itemHits []EntityRef
	if strings.TrimSpace(itemText) != "" {
		itemHits = searchItems(ctx, pool, tu.TenantID, strings.TrimSuffix(itemText, "s"), 5)
		if len(itemHits) == 0 {
			itemHits = searchItems(ctx, pool, tu.TenantID, itemText, 5)
		}
		if len(itemHits) == 0 {
			msg := "I couldn't find an item called \"" + itemText + "\". Did you mean something else?"
			sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, msg, nil, "", llm.Usage{}, body.Attachments...)
			return askResult{Mode: "draft", Message: msg, UsedAI: false, SessionID: sid}
		}
		if len(itemHits) > 1 {
			itemChoices := make([]draftengine.PendingChoice, 0, len(itemHits))
			labels := make([]string, 0, len(itemHits))
			for i, it := range itemHits {
				if i >= 5 {
					break
				}
				itemChoices = append(itemChoices, draftengine.PendingChoice{
					Token: fmt.Sprintf("c:%d", i+1), Label: it.Label, RefID: it.ID, RefKind: "item",
				})
				labels = append(labels, it.Label)
			}
			question := "Which item?"
			sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, question, nil, "", llm.Usage{}, body.Attachments...)
			_, _ = storeCollectingDraft(ctx, pool, tu, sid, gate.TypeKey, question, itemChoices, query)
			return askResult{
				Mode: "draft", Message: question, UsedAI: false, SessionID: sid,
				Clarify: &ClarifyPayload{Question: question, Choices: labels},
				PendingDraft: pendingHint(gate.TypeKey, string(draftengine.StageCollecting)),
			}
		}
	}

	if qty <= 0 && itemText != "" {
		q := "How many?"
		sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, q, nil, "", llm.Usage{}, body.Attachments...)
		_, _ = storeCollectingDraft(ctx, pool, tu, sid, gate.TypeKey, q, nil, query)
		return askResult{
			Mode: "draft", Message: q, UsedAI: false, SessionID: sid,
			Clarify: &ClarifyPayload{Question: q, Choices: []string{}},
			PendingDraft: pendingHint(gate.TypeKey, string(draftengine.StageCollecting)),
		}
	}

	payload := map[string]any{
		"stage":    string(draftengine.StageConfirming),
		"type_key": gate.TypeKey,
		"note":     query,
	}
	fields := map[string]draftengine.SourcedValue{}
	var sourcedLines []map[string]draftengine.SourcedValue
	if len(partnerHits) == 1 {
		payload["partner_id"] = partnerHits[0].ID
		payload["partner_name"] = partnerHits[0].Name
		fields["customer"] = draftengine.SourcedValue{Value: partnerHits[0].ID, Label: partnerHits[0].Name, Source: draftengine.SourceRecord}
	}
	if len(itemHits) == 1 {
		lineQty := qty
		if lineQty <= 0 {
			lineQty = 1.0
		}
		payload["lines"] = []any{map[string]any{
			"item_id": itemHits[0].ID, "item_code": itemHits[0].Code, "item_name": itemHits[0].Label, "qty": lineQty,
		}}
		payload["item_id"] = itemHits[0].ID
		payload["item_name"] = itemHits[0].Label
		payload["qty"] = lineQty
		sourcedLines = append(sourcedLines, map[string]draftengine.SourcedValue{
			"item": {Value: itemHits[0].ID, Label: itemHits[0].Label, Source: draftengine.SourceRecord},
			"qty":  {Value: lineQty, Label: fmt.Sprintf("%.0f", lineQty), Source: draftengine.SourceUserSaid},
		})
	}
	if extracted.ParsedDateOK {
		payload["delivery_date"] = extracted.ParsedDate.Format("2006-01-02")
		fields["delivery_date"] = draftengine.SourcedValue{
			Value: extracted.ParsedDate.Format("2006-01-02"), Label: extracted.ParsedDate.Format("2006-01-02"), Source: draftengine.SourceUserSaid,
		}
	}

	confirmMsg := draftengine.ConfirmationSummary(fields, sourcedLines)
	sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, confirmMsg, nil, "", llm.Usage{}, body.Attachments...)
	draft := actionDraft{
		Type:    openDraftType(gate.TypeKey),
		Summary: confirmMsg,
		Payload: payload,
		Reason:  "Waiting for ok before the approve card.",
		Evidence: []map[string]any{
			{"label": "source", "detail": "user message"},
			{"label": "type", "detail": gate.TypeKey},
		},
	}
	if id, err := StoreActionDraft(ctx, pool, tu, sid, draft, draft.Reason); err == nil && id != "" {
		_ = updateEngineDraftPayload(ctx, pool, tu, id, payload, draftengine.StageConfirming, confirmMsg)
	}
	return askResult{
		Mode: "draft", Message: confirmMsg, UsedAI: false, SessionID: sid,
		PendingDraft: pendingHint(gate.TypeKey, string(draftengine.StageConfirming)),
		Steps: []askStepEvent{
			{Kind: "notice", Label: "Draft engine"},
			{Kind: "answer", Label: "confirm"},
		},
	}
}

func draftRefuseResult(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, body askBody, pathname, query string, r draftengine.Refusal) askResult {
	links := []deepLink{}
	if r.Href != "" {
		links = append(links, deepLink{Label: "Open screen", Href: r.Href})
	}
	sid := helpassistant.PersistSession(ctx, pool, tu, body.SessionID, pathname, query, r.Message, nil, "", llm.Usage{}, body.Attachments...)
	return askResult{
		Mode: "draft", Message: r.Message, UsedAI: false, SessionID: sid, DeepLinks: links,
		Steps: []askStepEvent{{Kind: "notice", Label: r.Code}},
	}
}
