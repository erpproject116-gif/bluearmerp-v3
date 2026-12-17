package copilot

import (
	"context"
	"encoding/json"
	"os"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/copilot/agent"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/helpassistant"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

// agentLoopEnabled defaults on; set COPILOT_AGENT_LOOP=0 to force keyword-only ops.
func agentLoopEnabled() bool {
	raw := strings.TrimSpace(os.Getenv("COPILOT_AGENT_LOOP"))
	if raw == "" {
		return true
	}
	switch strings.ToLower(raw) {
	case "0", "false", "off", "no":
		return false
	default:
		return true
	}
}

func agentSystemPrompt(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser) string {
	base := `Baiko agent (` + OpsSystemPromptVersion + `).
` + opsSystemPrompt + `

You may call tools from the provided list. Prefer one focused tool when it answers the question.
If the question is ambiguous (two customers, unclear item), call ask_user with a short question and up to 5 choices instead of guessing.
After tool results, write a short plain Markdown answer for the signed-in user.
Never invent pesos, quantities, or documents that are not in the tool JSON.
Always format money with ₱ and thousands separators.`
	if g := GlossaryPromptBlock(); g != "" {
		base += "\n\n" + g
	}
	if cg := CompanyGlossaryBlock(ctx, pool, tu.TenantID); cg != "" {
		base += "\n\n" + cg
	}
	if mem := LoadMemoryBullets(ctx, pool, tu); mem != "" {
		base += "\n\n" + mem
	}
	return base
}

// tryAgentOps runs the tool-calling loop. On failure the caller falls back to keyword tools.
func tryAgentOps(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, cfg helpassistant.Config, query, pathname string, sessionID *int64, maskLevel string, sinks ...askEventSink) (askResult, llm.Usage, bool) {
	var sink askEventSink = noopAskSink{}
	if len(sinks) > 0 && sinks[0] != nil {
		sink = sinks[0]
	}
	if !agentLoopEnabled() || !cfg.CopilotAvailable() {
		return askResult{}, llm.Usage{}, false
	}
	tools := ToolsForUser(tu)
	if len(tools) == 0 {
		return askResult{}, llm.Usage{}, false
	}
	client := cfg.NewDashScopeClient()
	if !client.Enabled() {
		return askResult{}, llm.Usage{}, false
	}
	budgets := agent.DefaultBudgets()
	model := summaryModel(cfg)
	if agent.WantsMultiStep(query) {
		budgets = agent.MultiStepBudgets()
		if strings.TrimSpace(cfg.MediumModel) != "" {
			model = cfg.MediumModel
		}
	}

	mem := LoadSessionMemory(ctx, pool, tu, sessionID)
	history := BuildHistoryMessages(mem, maskLevel)
	pc := ParsePageContext(pathname)
	userQuery := MaskText(maskLevel, query)
	if hint := PageContextHint(pc); hint != "" {
		userQuery = hint + "\n\n" + userQuery
		// Prefer document_lookup for the open page when the user asks vaguely.
		if pc.DocType != "" && pc.DocType != "customer" && len(strings.Fields(query)) <= 6 {
			userQuery += "\n(If helpful, use document_lookup for this open record.)"
		}
	}

	var collected []toolResult
	var links []deepLink
	var draft *actionDraft
	var clarify *ClarifyPayload
	toolPayloads := map[string]string{}
	var steps []askStepEvent

	runTool := func(ctx context.Context, name string, args map[string]any) (string, error) {
		seq := len(steps) + 1
		label := "Running " + name
		steps = append(steps, askStepEvent{Kind: "tool", Label: label, Tool: name})
		sink.Emit("step_started", map[string]any{"seq": seq, "kind": "tool", "tool": name, "label": label})
		tr := RunRegisteredTool(ctx, pool, tu, name, args)
		collected = append(collected, tr)
		links = append(links, tr.DeepLinks...)
		if tr.ActionDraft != nil {
			draft = tr.ActionDraft
		}
		if name == "ask_user" && tr.OK {
			var c ClarifyPayload
			if json.Unmarshal(tr.Data, &c) == nil {
				clarify = &c
			}
		}
		packed, _, _ := PackTools([]toolResult{tr}, 4_000)
		masked := MaskText(maskLevel, packed)
		toolPayloads[name] = masked
		doneLabel := label
		if tr.OK {
			doneLabel = "Finished " + name
		} else if tr.Denied {
			doneLabel = "Skipped " + name + " (no permission)"
		}
		sink.Emit("step_done", map[string]any{"seq": seq, "ok": tr.OK, "denied": tr.Denied, "label": doneLabel})
		return FenceUntrusted("tool:"+name, masked), nil
	}

	res, err := agent.Run(ctx, client, runTool, agent.Input{
		Query:        userQuery,
		SystemPrompt: agentSystemPrompt(ctx, pool, tu),
		Tools:        tools,
		Model:        model,
		Budgets:      budgets,
		History:      history,
	})
	if err != nil || strings.TrimSpace(res.Message) == "" {
		return askResult{}, llm.Usage{}, false
	}

	msg := res.Message
	var sources []agentSource
	if clarify == nil {
		check := agent.CheckAnswer(msg, toolPayloads)
		for _, s := range check.Sources {
			sources = append(sources, agentSource{Tool: s.Tool, Label: s.Label, Detail: s.Detail})
		}
		if !check.OK && check.SanitizedAnswer != "" {
			msg = check.SanitizedAnswer
			steps = append(steps, askStepEvent{Kind: "notice", Label: "Checked figures against tool data"})
		}
	} else {
		msg = clarify.Question
	}
	steps = append(steps, askStepEvent{Kind: "answer", Label: "Answer ready"})

	return askResult{
		Mode:        "ops",
		Message:     msg,
		UsedAI:      true,
		Tools:       collected,
		DeepLinks:   links,
		ActionDraft: draft,
		Model:       res.Model,
		Clarify:     clarify,
		Sources:     sources,
		Steps:       steps,
	}, res.Usage, true
}
