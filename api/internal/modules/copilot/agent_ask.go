package copilot

import (
	"context"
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

const agentOpsSystemPrompt = `Baiko agent (` + OpsSystemPromptVersion + `).
` + opsSystemPrompt + `

You may call tools from the provided list. Prefer one focused tool when it answers the question.
After tool results, write a short plain Markdown answer for the signed-in user.
Never invent pesos, quantities, or documents that are not in the tool JSON.
Always format money with ₱ and thousands separators.`

// tryAgentOps runs the P1.3 tool-calling loop. On failure the caller falls back to keyword tools.
func tryAgentOps(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, cfg helpassistant.Config, query string, maskLevel string) (askResult, llm.Usage, bool) {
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

	var collected []toolResult
	var links []deepLink
	var draft *actionDraft

	runTool := func(ctx context.Context, name string, args map[string]any) (string, error) {
		tr := RunRegisteredTool(ctx, pool, tu, name, args)
		collected = append(collected, tr)
		links = append(links, tr.DeepLinks...)
		if tr.ActionDraft != nil {
			draft = tr.ActionDraft
		}
		packed, _, _ := PackTools([]toolResult{tr}, 4_000)
		masked := MaskText(maskLevel, packed)
		return FenceUntrusted("tool:"+name, masked), nil
	}

	res, err := agent.Run(ctx, client, runTool, agent.Input{
		Query:        MaskText(maskLevel, query),
		SystemPrompt: agentOpsSystemPrompt,
		Tools:        tools,
		Model:        model,
		Budgets:      budgets,
	})
	if err != nil || strings.TrimSpace(res.Message) == "" {
		return askResult{}, llm.Usage{}, false
	}

	return askResult{
		Mode:        "ops",
		Message:     res.Message,
		UsedAI:      true,
		Tools:       collected,
		DeepLinks:   links,
		ActionDraft: draft,
		Model:       res.Model,
	}, res.Usage, true
}
