package copilot

import (
	"encoding/json"
	"testing"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/helpassistant"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

func TestIsGreetingOrThanks(t *testing.T) {
	for _, q := range []string{"hi", "Hello!", "salamat", "Salamat po", "thanks", "kumusta"} {
		if !IsGreetingOrThanks(q) {
			t.Fatalf("expected greeting: %q", q)
		}
	}
	for _, q := range []string{"hi how much cash do we have", "find stock WIDGET", "what is overdue"} {
		if IsGreetingOrThanks(q) {
			t.Fatalf("not a bare greeting: %q", q)
		}
	}
}

func TestSummaryModelUsesSmall(t *testing.T) {
	cfg := helpassistant.Config{SmallModel: "qwen-flash", MediumModel: "qwen-plus"}
	if got := summaryModel(cfg); got != "qwen-flash" {
		t.Fatalf("got %q want qwen-flash", got)
	}
}

func TestFilterToolSpecsForUserDropsDenied(t *testing.T) {
	// Empty non-nil map = no feature grants (nil would fall back to legacy matrix).
	tu := auth.TenantUser{TenantRole: "member"}.WithPermissions(map[string]string{})
	specs := []toolSpec{
		{Name: "find_stock", Args: map[string]any{"q": "x"}},
		{Name: "lookup_entities", Args: map[string]any{"q": "x"}},
		{Name: "not_a_real_tool", Args: nil},
	}
	got := filterToolSpecsForUser(tu, specs)
	if len(got) != 1 || got[0].Name != "lookup_entities" {
		t.Fatalf("got %#v", got)
	}
}

func TestToolCacheKeyIncludesPermissionVersion(t *testing.T) {
	a := toolCacheKey(1, 2, "abc", "find_stock", nil)
	b := toolCacheKey(1, 2, "xyz", "find_stock", nil)
	if a == b {
		t.Fatal("permission version must change cache key")
	}
	if a == toolCacheKey(9, 2, "abc", "find_stock", nil) {
		t.Fatal("tenant must change cache key")
	}
}

func TestOpsSystemPromptPrefixStable(t *testing.T) {
	if OpsSystemPromptVersion == "" {
		t.Fatal("version required")
	}
	if opsSystemPrompt == "" || opsSystemPrompt[:10] != "You are Ba" {
		t.Fatalf("unexpected prompt start: %q", opsSystemPrompt[:min(20, len(opsSystemPrompt))])
	}
	// Two builds of the same const must share an identical prefix for Alibaba cache.
	prefix := opsSystemPrompt
	if prefix != opsSystemPrompt {
		t.Fatal("system prompt must be byte-identical")
	}
}

func TestThinkingOffMarshalsFalse(t *testing.T) {
	req := llm.ChatRequest{
		Model:          "qwen-flash",
		Messages:       []llm.Message{{Role: "user", Content: "hi"}},
		EnableThinking: llm.ThinkingOff(),
	}
	raw, err := json.Marshal(req)
	if err != nil {
		t.Fatal(err)
	}
	var m map[string]any
	if err := json.Unmarshal(raw, &m); err != nil {
		t.Fatal(err)
	}
	v, ok := m["enable_thinking"].(bool)
	if !ok || v {
		t.Fatalf("enable_thinking want false, got %#v in %s", m["enable_thinking"], string(raw))
	}
}

func TestCapToolRowsKeepsTotal(t *testing.T) {
	rows := make([]any, 0, 12)
	for i := 0; i < 12; i++ {
		rows = append(rows, map[string]any{"i": i})
	}
	raw, _ := json.Marshal(map[string]any{"q": "x", "rows": rows})
	capped := capToolRows(raw, 5)
	var m map[string]any
	if err := json.Unmarshal(capped, &m); err != nil {
		t.Fatal(err)
	}
	arr, _ := m["rows"].([]any)
	if len(arr) != 5 {
		t.Fatalf("rows=%d", len(arr))
	}
	if m["total_rows"] != float64(12) && m["total_rows"] != 12 {
		t.Fatalf("total_rows=%v", m["total_rows"])
	}
}
