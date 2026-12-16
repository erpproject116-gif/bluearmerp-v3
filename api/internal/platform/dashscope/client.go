package dashscope

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

// DefaultBaseURL is the legacy international DashScope endpoint.
// Singapore workspace keys should set DASHSCOPE_BASE_URL to your Model Studio workspace URL:
// https://{workspace-id}.ap-southeast-1.maas.aliyuncs.com/compatible-mode/v1
const DefaultBaseURL = "https://dashscope-intl.aliyuncs.com/compatible-mode/v1"

const (
	maxHTTPAttempts = 2 // 1 try + 1 retry on 429/5xx (COST-PLAN / ARCHITECTURE)
	retryBackoff    = 400 * time.Millisecond
)

// NormalizeBaseURL fixes common Model Studio console URLs (e.g. .../api/v1 → .../compatible-mode/v1).
// Invalid values (empty, missing scheme, or accidental env-var names like "DASHSCOPE_BASE_URL") fall back to DefaultBaseURL.
func NormalizeBaseURL(raw string) string {
	raw = strings.TrimSpace(raw)
	if raw == "" || strings.EqualFold(raw, "DASHSCOPE_BASE_URL") {
		return DefaultBaseURL
	}
	raw = strings.TrimRight(raw, "/")
	if strings.HasSuffix(raw, "/api/v1") {
		raw = strings.TrimSuffix(raw, "/api/v1") + "/compatible-mode/v1"
	}
	if !strings.HasPrefix(raw, "https://") && !strings.HasPrefix(raw, "http://") {
		return DefaultBaseURL
	}
	return raw
}

// Client calls Alibaba Cloud DashScope (Qwen) chat completions API.
type Client struct {
	APIKey     string
	HTTPClient *http.Client
	BaseURL    string
}

func NewClient(apiKey string) Client {
	return Client{
		APIKey: strings.TrimSpace(apiKey),
		HTTPClient: &http.Client{
			Timeout: 120 * time.Second,
		},
		BaseURL: DefaultBaseURL,
	}
}

func (c Client) Enabled() bool {
	return c.APIKey != ""
}

type chatResponse struct {
	Model   string `json:"model"`
	Choices []struct {
		Message struct {
			Content   string         `json:"content"`
			ToolCalls []llm.ToolCall `json:"tool_calls"`
		} `json:"message"`
		Delta struct {
			Content   string         `json:"content"`
			ToolCalls []llm.ToolCall `json:"tool_calls"`
		} `json:"delta"`
		FinishReason string `json:"finish_reason"`
	} `json:"choices"`
	Usage *struct {
		PromptTokens     int `json:"prompt_tokens"`
		CompletionTokens int `json:"completion_tokens"`
		TotalTokens      int `json:"total_tokens"`
	} `json:"usage"`
	Error *struct {
		Message string `json:"message"`
		Code    any    `json:"code"`
	} `json:"error"`
}

func (c Client) httpClient() *http.Client {
	if c.HTTPClient != nil {
		return c.HTTPClient
	}
	return &http.Client{Timeout: 120 * time.Second}
}

func (c Client) postChat(ctx context.Context, req llm.ChatRequest) (*http.Response, error) {
	if !c.Enabled() {
		return nil, fmt.Errorf("DASHSCOPE_API_KEY not configured")
	}
	if strings.TrimSpace(req.Model) == "" {
		return nil, fmt.Errorf("model is required")
	}
	if len(req.Messages) == 0 {
		return nil, fmt.Errorf("messages are required")
	}

	body, err := json.Marshal(req)
	if err != nil {
		return nil, err
	}

	base := NormalizeBaseURL(c.BaseURL)
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, base+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	httpReq.Header.Set("Authorization", "Bearer "+c.APIKey)
	httpReq.Header.Set("Content-Type", "application/json")
	if req.Stream {
		httpReq.Header.Set("Accept", "text/event-stream")
	}

	return c.httpClient().Do(httpReq)
}

func retryableStatus(code int) bool {
	return code == http.StatusTooManyRequests || code >= 500
}

func (c Client) postChatWithRetry(ctx context.Context, req llm.ChatRequest) (*http.Response, error) {
	var lastRes *http.Response
	var lastErr error
	for attempt := 1; attempt <= maxHTTPAttempts; attempt++ {
		res, err := c.postChat(ctx, req)
		if err != nil {
			lastErr = err
			if attempt < maxHTTPAttempts {
				select {
				case <-ctx.Done():
					return nil, ctx.Err()
				case <-time.After(retryBackoff):
				}
				continue
			}
			return nil, err
		}
		if retryableStatus(res.StatusCode) && attempt < maxHTTPAttempts {
			_, _ = io.Copy(io.Discard, io.LimitReader(res.Body, 1<<20))
			_ = res.Body.Close()
			select {
			case <-ctx.Done():
				return nil, ctx.Err()
			case <-time.After(retryBackoff):
			}
			lastRes = res
			continue
		}
		return res, nil
	}
	if lastRes != nil {
		return lastRes, nil
	}
	return nil, lastErr
}

func parseUsage(u *struct {
	PromptTokens     int `json:"prompt_tokens"`
	CompletionTokens int `json:"completion_tokens"`
	TotalTokens      int `json:"total_tokens"`
}) llm.Usage {
	if u == nil {
		return llm.Usage{}
	}
	total := u.TotalTokens
	if total == 0 {
		total = u.PromptTokens + u.CompletionTokens
	}
	return llm.Usage{
		PromptTokens:     u.PromptTokens,
		CompletionTokens: u.CompletionTokens,
		TotalTokens:      total,
	}
}

func httpError(status int, base string, raw []byte) error {
	msg := strings.TrimSpace(string(raw))
	if len(msg) > 240 {
		msg = msg[:240] + "…"
	}
	return fmt.Errorf("dashscope HTTP %d at %s/chat/completions: %s", status, base, msg)
}

// ChatCompletion sends a chat request and returns the assistant message text.
func (c Client) ChatCompletion(ctx context.Context, req llm.ChatRequest) (string, error) {
	res, err := c.ChatCompletionWithUsage(ctx, req)
	if err != nil {
		return "", err
	}
	return res.Content, nil
}

// ChatCompletionWithUsage returns content, tool calls, and token usage when provided.
func (c Client) ChatCompletionWithUsage(ctx context.Context, req llm.ChatRequest) (llm.ChatResult, error) {
	req.Stream = false
	httpRes, err := c.postChatWithRetry(ctx, req)
	if err != nil {
		return llm.ChatResult{}, err
	}
	defer httpRes.Body.Close()

	raw, err := io.ReadAll(io.LimitReader(httpRes.Body, 8<<20))
	if err != nil {
		return llm.ChatResult{}, err
	}
	base := NormalizeBaseURL(c.BaseURL)
	if httpRes.StatusCode < 200 || httpRes.StatusCode >= 300 {
		return llm.ChatResult{}, httpError(httpRes.StatusCode, base, raw)
	}

	var parsed chatResponse
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return llm.ChatResult{}, fmt.Errorf("dashscope response decode: %w", err)
	}
	if parsed.Error != nil && strings.TrimSpace(parsed.Error.Message) != "" {
		return llm.ChatResult{}, fmt.Errorf("dashscope: %s", parsed.Error.Message)
	}
	if len(parsed.Choices) == 0 {
		return llm.ChatResult{}, fmt.Errorf("dashscope returned empty completion")
	}
	choice := parsed.Choices[0]
	content := strings.TrimSpace(choice.Message.Content)
	toolCalls := choice.Message.ToolCalls
	if content == "" && len(toolCalls) == 0 {
		return llm.ChatResult{}, fmt.Errorf("dashscope returned empty completion")
	}
	model := parsed.Model
	if model == "" {
		model = req.Model
	}
	return llm.ChatResult{
		Content:      content,
		Usage:        parseUsage(parsed.Usage),
		Model:        model,
		FinishReason: choice.FinishReason,
		ToolCalls:    toolCalls,
	}, nil
}

type toolCallAcc struct {
	id, name, args string
}

// ChatCompletionStream streams SSE deltas; onChunk may be nil.
// Tool-call argument fragments are accumulated; the final ChatResult.ToolCalls is complete.
func (c Client) ChatCompletionStream(ctx context.Context, req llm.ChatRequest, onChunk func(llm.StreamChunk) error) (llm.ChatResult, error) {
	req.Stream = true
	httpRes, err := c.postChatWithRetry(ctx, req)
	if err != nil {
		return llm.ChatResult{}, err
	}
	defer httpRes.Body.Close()

	base := NormalizeBaseURL(c.BaseURL)
	if httpRes.StatusCode < 200 || httpRes.StatusCode >= 300 {
		raw, _ := io.ReadAll(io.LimitReader(httpRes.Body, 1<<20))
		return llm.ChatResult{}, httpError(httpRes.StatusCode, base, raw)
	}

	var (
		content      strings.Builder
		usage        llm.Usage
		model        = req.Model
		finishReason string
		acc          = map[int]*toolCallAcc{}
	)

	scanner := bufio.NewScanner(httpRes.Body)
	scanner.Buffer(make([]byte, 0, 64*1024), 1024*1024)
	for scanner.Scan() {
		line := scanner.Text()
		if !strings.HasPrefix(line, "data:") {
			continue
		}
		payload := strings.TrimSpace(strings.TrimPrefix(line, "data:"))
		if payload == "" {
			continue
		}
		if payload == "[DONE]" {
			chunk := llm.StreamChunk{Done: true, Usage: &usage, ToolCalls: finalizeToolAcc(acc)}
			if onChunk != nil {
				if err := onChunk(chunk); err != nil {
					return llm.ChatResult{}, err
				}
			}
			break
		}
		var parsed chatResponse
		if err := json.Unmarshal([]byte(payload), &parsed); err != nil {
			continue
		}
		if parsed.Error != nil && strings.TrimSpace(parsed.Error.Message) != "" {
			return llm.ChatResult{}, fmt.Errorf("dashscope: %s", parsed.Error.Message)
		}
		if parsed.Model != "" {
			model = parsed.Model
		}
		if parsed.Usage != nil {
			usage = parseUsage(parsed.Usage)
		}
		if len(parsed.Choices) == 0 {
			continue
		}
		ch := parsed.Choices[0]
		if ch.FinishReason != "" {
			finishReason = ch.FinishReason
		}
		delta := ch.Delta.Content
		if delta == "" {
			delta = ch.Message.Content
		}
		if delta != "" {
			content.WriteString(delta)
			if onChunk != nil {
				if err := onChunk(llm.StreamChunk{Delta: delta}); err != nil {
					return llm.ChatResult{}, err
				}
			}
		}
		frags := ch.Delta.ToolCalls
		if len(frags) == 0 {
			frags = ch.Message.ToolCalls
		}
		if len(frags) > 0 {
			mergeToolAcc(acc, frags)
			if onChunk != nil {
				if err := onChunk(llm.StreamChunk{ToolCalls: frags}); err != nil {
					return llm.ChatResult{}, err
				}
			}
		}
	}
	if err := scanner.Err(); err != nil {
		return llm.ChatResult{}, err
	}
	toolCalls := finalizeToolAcc(acc)
	out := strings.TrimSpace(content.String())
	if out == "" && len(toolCalls) == 0 {
		return llm.ChatResult{}, fmt.Errorf("dashscope returned empty stream completion")
	}
	return llm.ChatResult{
		Content:      out,
		Usage:        usage,
		Model:        model,
		FinishReason: finishReason,
		ToolCalls:    toolCalls,
	}, nil
}

func mergeToolAcc(acc map[int]*toolCallAcc, frags []llm.ToolCall) {
	for i, f := range frags {
		idx := i
		if f.Index != nil {
			idx = *f.Index
		}
		slot, ok := acc[idx]
		if !ok {
			slot = &toolCallAcc{}
			acc[idx] = slot
		}
		if f.ID != "" {
			slot.id = f.ID
		}
		if f.Function.Name != "" {
			slot.name += f.Function.Name
		}
		if f.Function.Arguments != "" {
			slot.args += f.Function.Arguments
		}
	}
}

func finalizeToolAcc(acc map[int]*toolCallAcc) []llm.ToolCall {
	if len(acc) == 0 {
		return nil
	}
	max := -1
	for i := range acc {
		if i > max {
			max = i
		}
	}
	out := make([]llm.ToolCall, 0, max+1)
	for i := 0; i <= max; i++ {
		slot, ok := acc[i]
		if !ok || (slot.name == "" && slot.args == "") {
			continue
		}
		out = append(out, llm.ToolCall{
			ID:   slot.id,
			Type: "function",
			Function: llm.FunctionCall{
				Name:      slot.name,
				Arguments: slot.args,
			},
		})
	}
	return out
}
