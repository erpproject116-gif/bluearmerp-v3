package llm

import (
	"context"
	"encoding/json"
)

// ContentPart is an OpenAI-compatible multimodal message part.
type ContentPart struct {
	Type     string `json:"type"`
	Text     string `json:"text,omitempty"`
	ImageURL *struct {
		URL string `json:"url"`
	} `json:"image_url,omitempty"`
}

// ToolFunction is the function definition inside a tools[] entry.
type ToolFunction struct {
	Name        string          `json:"name"`
	Description string          `json:"description,omitempty"`
	Parameters  json.RawMessage `json:"parameters,omitempty"`
}

// Tool is an OpenAI-compatible tools[] item (type=function).
type Tool struct {
	Type     string       `json:"type"`
	Function ToolFunction `json:"function"`
}

// FunctionCall is the function payload inside a tool_call.
type FunctionCall struct {
	Name      string `json:"name"`
	Arguments string `json:"arguments"`
}

// ToolCall is a model-requested tool invocation.
type ToolCall struct {
	ID       string       `json:"id,omitempty"`
	Type     string       `json:"type,omitempty"`
	Function FunctionCall `json:"function"`
	Index    *int         `json:"index,omitempty"` // stream deltas only
}

// Message is a chat completion message.
type Message struct {
	Role       string     `json:"role"`
	Content    any        `json:"content,omitempty"`
	Name       string     `json:"name,omitempty"`
	ToolCalls  []ToolCall `json:"tool_calls,omitempty"`
	ToolCallID string     `json:"tool_call_id,omitempty"`
}

// ChatRequest is an OpenAI-compatible chat completion request.
type ChatRequest struct {
	Model             string            `json:"model"`
	Messages          []Message         `json:"messages"`
	Temperature       float64           `json:"temperature,omitempty"`
	MaxTokens         int               `json:"max_tokens,omitempty"`
	ResponseFormat    map[string]string `json:"response_format,omitempty"`
	Stream            bool              `json:"stream,omitempty"`
	Tools             []Tool            `json:"tools,omitempty"`
	ToolChoice        any               `json:"tool_choice,omitempty"` // "auto"|"none"|"required"|object
	ParallelToolCalls *bool             `json:"parallel_tool_calls,omitempty"`
	// EnableThinking is DashScope/Qwen-specific (OpenAI-compatible extension).
	// Use ThinkingOff() so false is marshaled (omitempty would drop a plain bool false).
	EnableThinking *bool `json:"enable_thinking,omitempty"`
}

// ThinkingOff returns a pointer to false for ChatRequest.EnableThinking.
func ThinkingOff() *bool {
	v := false
	return &v
}

// Usage is token accounting from the provider when available.
type Usage struct {
	PromptTokens     int `json:"prompt_tokens"`
	CompletionTokens int `json:"completion_tokens"`
	TotalTokens      int `json:"total_tokens"`
}

// ChatResult is a non-streaming completion with optional usage and tool calls.
type ChatResult struct {
	Content      string
	Usage        Usage
	Model        string
	FinishReason string
	ToolCalls    []ToolCall
}

// StreamChunk is one SSE delta from a streaming chat completion.
type StreamChunk struct {
	Delta     string
	Done      bool
	Usage     *Usage
	ToolCalls []ToolCall // populated when a tool_call fragment or final set is available
}

// Client calls a chat-completions-compatible LLM API (DashScope, etc.).
type Client interface {
	ChatCompletion(ctx context.Context, req ChatRequest) (string, error)
	Enabled() bool
}

// UsageClient returns token usage when the provider supplies it.
type UsageClient interface {
	Client
	ChatCompletionWithUsage(ctx context.Context, req ChatRequest) (ChatResult, error)
}

// StreamClient streams chat completions over SSE.
type StreamClient interface {
	Client
	ChatCompletionStream(ctx context.Context, req ChatRequest, onChunk func(StreamChunk) error) (ChatResult, error)
}
