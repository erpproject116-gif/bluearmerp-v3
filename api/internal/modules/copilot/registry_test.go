package copilot

import (
	"encoding/json"
	"strings"
	"testing"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

func TestLookupTool_Unknown(t *testing.T) {
	if _, ok := LookupTool("drop_database"); ok {
		t.Fatal("unknown tool must not be registered")
	}
}

func TestLookupTool_FindStock(t *testing.T) {
	m, ok := LookupTool("find_stock")
	if !ok || !m.BranchData || m.Risk != "read" {
		t.Fatalf("find_stock meta: %+v ok=%v", m, ok)
	}
}

func TestEveryRegisteredToolHasSchema(t *testing.T) {
	tools := ListRegisteredTools()
	if len(tools) < 28 {
		t.Fatalf("expected ≥28 tools (P1.2+P1.4), got %d", len(tools))
	}
	for _, m := range tools {
		if m.Name == "" {
			t.Fatal("empty name")
		}
		if strings.TrimSpace(m.Description) == "" {
			t.Fatalf("%s: missing description", m.Name)
		}
		if m.Risk != "read" && m.Risk != "draft" {
			t.Fatalf("%s: bad risk %q", m.Name, m.Risk)
		}
		if len(m.Parameters) == 0 {
			t.Fatalf("%s: missing parameters schema", m.Name)
		}
		var schema map[string]any
		if err := json.Unmarshal(m.Parameters, &schema); err != nil {
			t.Fatalf("%s: invalid JSON schema: %v", m.Name, err)
		}
		if schema["type"] != "object" {
			t.Fatalf("%s: schema type want object got %v", m.Name, schema["type"])
		}
		llmTool := m.AsLLMTool()
		if llmTool.Type != "function" || llmTool.Function.Name != m.Name {
			t.Fatalf("%s: AsLLMTool bad: %#v", m.Name, llmTool)
		}
		if len(llmTool.Function.Parameters) == 0 {
			t.Fatalf("%s: AsLLMTool empty parameters", m.Name)
		}
	}
}

func TestToolsForUserFiltersByPermission(t *testing.T) {
	denied := auth.TenantUser{TenantRole: "member"}.WithPermissions(map[string]string{})
	got := ToolsForUser(denied)
	for _, t0 := range got {
		meta, ok := LookupTool(t0.Function.Name)
		if !ok {
			t.Fatalf("unknown %s", t0.Function.Name)
		}
		if meta.Permission != "" {
			t.Fatalf("should not expose %s without permission", t0.Function.Name)
		}
	}
	owner := auth.TenantUser{IsTenantOwner: true}
	all := ToolsForUser(owner)
	if len(all) != len(ListRegisteredTools()) {
		t.Fatalf("owner tools=%d registry=%d", len(all), len(ListRegisteredTools()))
	}
}
