package dashscope

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

func TestChatCompletionWithUsage_parsesToolCalls(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/chat/completions" {
			t.Fatalf("path %s", r.URL.Path)
		}
		body, _ := io.ReadAll(r.Body)
		var req map[string]any
		if err := json.Unmarshal(body, &req); err != nil {
			t.Fatal(err)
		}
		if _, ok := req["tools"]; !ok {
			t.Fatal("expected tools in request")
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"model": "qwen-plus",
			"choices": []map[string]any{{
				"finish_reason": "tool_calls",
				"message": map[string]any{
					"content": "",
					"tool_calls": []map[string]any{{
						"id":   "call_1",
						"type": "function",
						"function": map[string]any{
							"name":      "find_stock",
							"arguments": `{"q":"HP 680"}`,
						},
					}},
				},
			}},
			"usage": map[string]any{"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15},
		})
	}))
	defer srv.Close()

	c := Client{APIKey: "sk-test", BaseURL: srv.URL, HTTPClient: srv.Client()}
	res, err := c.ChatCompletionWithUsage(context.Background(), llm.ChatRequest{
		Model:    "qwen-plus",
		Messages: []llm.Message{{Role: "user", Content: "stock?"}},
		Tools: []llm.Tool{{
			Type: "function",
			Function: llm.ToolFunction{
				Name:        "find_stock",
				Description: "Find stock",
				Parameters:  json.RawMessage(`{"type":"object","properties":{"q":{"type":"string"}}}`),
			},
		}},
		ToolChoice:        "auto",
		EnableThinking:    llm.ThinkingOff(),
		ParallelToolCalls: boolPtr(false),
	})
	if err != nil {
		t.Fatal(err)
	}
	if res.FinishReason != "tool_calls" {
		t.Fatalf("finish=%q", res.FinishReason)
	}
	if len(res.ToolCalls) != 1 || res.ToolCalls[0].Function.Name != "find_stock" {
		t.Fatalf("tool_calls=%#v", res.ToolCalls)
	}
	if res.Usage.TotalTokens != 15 {
		t.Fatalf("usage=%+v", res.Usage)
	}
}

func TestChatCompletionStream_accumulatesToolCalls(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/event-stream")
		flusher, _ := w.(http.Flusher)
		write := func(obj any) {
			b, _ := json.Marshal(obj)
			_, _ = w.Write([]byte("data: " + string(b) + "\n\n"))
			if flusher != nil {
				flusher.Flush()
			}
		}
		idx0 := 0
		write(map[string]any{
			"choices": []map[string]any{{
				"delta": map[string]any{
					"tool_calls": []map[string]any{{
						"index": 0,
						"id":    "call_s",
						"type":  "function",
						"function": map[string]any{
							"name":      "list_overdue_ar",
							"arguments": "",
						},
					}},
				},
			}},
		})
		write(map[string]any{
			"choices": []map[string]any{{
				"delta": map[string]any{
					"tool_calls": []map[string]any{{
						"index": idx0,
						"function": map[string]any{
							"arguments": `{"limit":5}`,
						},
					}},
				},
				"finish_reason": "tool_calls",
			}},
		})
		_, _ = w.Write([]byte("data: [DONE]\n\n"))
		if flusher != nil {
			flusher.Flush()
		}
	}))
	defer srv.Close()

	c := Client{APIKey: "sk-test", BaseURL: srv.URL, HTTPClient: srv.Client()}
	res, err := c.ChatCompletionStream(context.Background(), llm.ChatRequest{
		Model:    "qwen-plus",
		Messages: []llm.Message{{Role: "user", Content: "overdue?"}},
		Tools:    []llm.Tool{{Type: "function", Function: llm.ToolFunction{Name: "list_overdue_ar"}}},
	}, nil)
	if err != nil {
		t.Fatal(err)
	}
	if len(res.ToolCalls) != 1 {
		t.Fatalf("tool_calls=%#v", res.ToolCalls)
	}
	tc := res.ToolCalls[0]
	if tc.Function.Name != "list_overdue_ar" || tc.Function.Arguments != `{"limit":5}` {
		t.Fatalf("got %#v", tc)
	}
	if res.FinishReason != "tool_calls" {
		t.Fatalf("finish=%q", res.FinishReason)
	}
}

func TestChatCompletionWithUsage_retriesOnceOn429(t *testing.T) {
	var hits atomic.Int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		n := hits.Add(1)
		if n == 1 {
			w.WriteHeader(http.StatusTooManyRequests)
			_, _ = w.Write([]byte(`{"error":{"message":"rate"}}`))
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"model": "qwen-flash",
			"choices": []map[string]any{{
				"finish_reason": "stop",
				"message":       map[string]any{"content": "ok after retry"},
			}},
		})
	}))
	defer srv.Close()

	c := Client{APIKey: "sk-test", BaseURL: srv.URL, HTTPClient: srv.Client()}
	res, err := c.ChatCompletionWithUsage(context.Background(), llm.ChatRequest{
		Model:    "qwen-flash",
		Messages: []llm.Message{{Role: "user", Content: "hi"}},
	})
	if err != nil {
		t.Fatal(err)
	}
	if hits.Load() != 2 {
		t.Fatalf("hits=%d want 2", hits.Load())
	}
	if !strings.Contains(res.Content, "ok after retry") {
		t.Fatalf("content=%q", res.Content)
	}
}

func TestChatCompletionWithUsage_noRetryOn400(t *testing.T) {
	var hits atomic.Int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		hits.Add(1)
		w.WriteHeader(http.StatusBadRequest)
		_, _ = w.Write([]byte(`{"error":{"message":"bad"}}`))
	}))
	defer srv.Close()

	c := Client{APIKey: "sk-test", BaseURL: srv.URL, HTTPClient: srv.Client()}
	_, err := c.ChatCompletionWithUsage(context.Background(), llm.ChatRequest{
		Model:    "qwen-flash",
		Messages: []llm.Message{{Role: "user", Content: "hi"}},
	})
	if err == nil {
		t.Fatal("expected error")
	}
	if hits.Load() != 1 {
		t.Fatalf("hits=%d want 1", hits.Load())
	}
}

func boolPtr(v bool) *bool { return &v }
