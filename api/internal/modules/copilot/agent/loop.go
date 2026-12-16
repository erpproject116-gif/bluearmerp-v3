package agent

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

// ChatClient is the subset of DashScope usage API the loop needs.
type ChatClient interface {
	ChatCompletionWithUsage(ctx context.Context, req llm.ChatRequest) (llm.ChatResult, error)
}

// ToolRunner executes one registry tool and returns text for the model (already masked/fenced by the caller).
type ToolRunner func(ctx context.Context, name string, args map[string]any) (string, error)

// Input is one agent ask.
type Input struct {
	Query        string
	SystemPrompt string
	Tools        []llm.Tool
	Model        string
	Budgets      Budgets
	History      []llm.Message // optional prior turns (already trimmed by caller)
}

// Result is the loop outcome.
type Result struct {
	Message       string
	Usage         llm.Usage
	Model         string
	Steps         int
	StopReason    StopReason
	ToolNames     []string
	PartialNotice string
}

// Run executes the tool-calling loop until a final answer or a budget stop.
func Run(ctx context.Context, client ChatClient, runTool ToolRunner, in Input) (Result, error) {
	if client == nil {
		return Result{}, fmt.Errorf("llm client required")
	}
	if strings.TrimSpace(in.Model) == "" {
		return Result{}, fmt.Errorf("model required")
	}
	b := in.Budgets
	if b.MaxSteps <= 0 {
		b = DefaultBudgets()
	}
	if b.MaxTokens <= 0 {
		b.MaxTokens = DefaultBudgets().MaxTokens
	}
	if b.StepTimeout <= 0 {
		b.StepTimeout = DefaultBudgets().StepTimeout
	}
	if b.TotalTimeout <= 0 {
		b.TotalTimeout = DefaultBudgets().TotalTimeout
	}

	deadline := time.Now().Add(b.TotalTimeout)
	messages := make([]llm.Message, 0, 8+len(in.History))
	messages = append(messages, llm.Message{Role: "system", Content: in.SystemPrompt})
	messages = append(messages, in.History...)
	messages = append(messages, llm.Message{Role: "user", Content: in.Query})

	var (
		usage     llm.Usage
		toolNames []string
		lastText  string
	)

	for step := 1; step <= b.MaxSteps; step++ {
		if time.Now().After(deadline) {
			return partial(lastText, usage, in.Model, step-1, StopTime, toolNames), nil
		}
		if usage.TotalTokens >= b.MaxTokens {
			return partial(lastText, usage, in.Model, step-1, StopTokens, toolNames), nil
		}

		remain := time.Until(deadline)
		stepTO := b.StepTimeout
		if remain < stepTO {
			stepTO = remain
		}
		if stepTO <= 0 {
			return partial(lastText, usage, in.Model, step-1, StopTime, toolNames), nil
		}
		stepCtx, cancel := context.WithTimeout(ctx, stepTO)
		res, err := client.ChatCompletionWithUsage(stepCtx, llm.ChatRequest{
			Model:          in.Model,
			Messages:       messages,
			Tools:          in.Tools,
			ToolChoice:     "auto",
			Temperature:    0.2,
			MaxTokens:      800,
			EnableThinking: llm.ThinkingOff(),
		})
		cancel()
		if err != nil {
			if lastText != "" {
				out := partial(lastText, usage, in.Model, step-1, StopError, toolNames)
				return out, nil
			}
			return Result{StopReason: StopError, Model: in.Model, Usage: usage, Steps: step - 1}, err
		}
		usage = addUsage(usage, res.Usage)
		if res.Model != "" {
			in.Model = res.Model
		}
		if strings.TrimSpace(res.Content) != "" {
			lastText = strings.TrimSpace(res.Content)
		}

		if len(res.ToolCalls) == 0 {
			msg := lastText
			if msg == "" {
				msg = "I could not form an answer from the tools. Try rephrasing."
			}
			return Result{
				Message:    msg,
				Usage:      usage,
				Model:      in.Model,
				Steps:      step,
				StopReason: StopOK,
				ToolNames:  toolNames,
			}, nil
		}

		messages = append(messages, llm.Message{
			Role:      "assistant",
			Content:   res.Content,
			ToolCalls: res.ToolCalls,
		})
		for _, tc := range res.ToolCalls {
			name := strings.TrimSpace(tc.Function.Name)
			toolNames = append(toolNames, name)
			args := map[string]any{}
			if raw := strings.TrimSpace(tc.Function.Arguments); raw != "" {
				_ = json.Unmarshal([]byte(raw), &args)
			}
			toolCtx, toolCancel := context.WithTimeout(ctx, stepTO)
			content, toolErr := "", error(nil)
			if runTool != nil {
				content, toolErr = runTool(toolCtx, name, args)
			} else {
				toolErr = fmt.Errorf("no tool runner")
			}
			toolCancel()
			if toolErr != nil {
				content = fmt.Sprintf(`{"ok":false,"error":%q}`, toolErr.Error())
			}
			if strings.TrimSpace(content) == "" {
				content = `{"ok":false,"error":"empty tool result"}`
			}
			messages = append(messages, llm.Message{
				Role:       "tool",
				ToolCallID: tc.ID,
				Name:       name,
				Content:    content,
			})
		}

		if step == b.MaxSteps {
			// One more chance: force a text answer without tools would need tool_choice=none;
			// instead stop with partial from last content or a notice.
			return partial(lastText, usage, in.Model, step, StopSteps, toolNames), nil
		}
	}
	return partial(lastText, usage, in.Model, b.MaxSteps, StopSteps, toolNames), nil
}

func partial(text string, usage llm.Usage, model string, steps int, reason StopReason, tools []string) Result {
	msg := strings.TrimSpace(text)
	notice := PartialNotice
	if msg == "" {
		msg = notice
		notice = ""
	} else {
		msg = notice + "\n\n" + msg
	}
	return Result{
		Message:       msg,
		Usage:         usage,
		Model:         model,
		Steps:         steps,
		StopReason:    reason,
		ToolNames:     tools,
		PartialNotice: notice,
	}
}

func addUsage(a, b llm.Usage) llm.Usage {
	return llm.Usage{
		PromptTokens:     a.PromptTokens + b.PromptTokens,
		CompletionTokens: a.CompletionTokens + b.CompletionTokens,
		TotalTokens:      a.TotalTokens + b.TotalTokens,
	}
}

// WantsMultiStep heuristically picks the 6-step budget.
func WantsMultiStep(query string) bool {
	q := strings.ToLower(query)
	for _, h := range []string{
		" then ", " and then ", " after that", "draft", "follow-up", "follow up",
		"top 3", "top three", "for each", "multi", "also create", "also draft",
	} {
		if strings.Contains(q, h) {
			return true
		}
	}
	return false
}
