package baikoeval

import (
	"strings"
	"testing"
)

func TestRenderP41Markdown_fixture(t *testing.T) {
	out := RenderP41Markdown([]VoiceClipRow{{
		WhatWasSaid:    "Magkano cash natin?",
		WhatBaikoHeard: "Magkano cash natin",
		Model:          "qwen3-asr-flash",
		Seconds:        3,
		CostPHP:        0.0075,
	}})
	if !strings.Contains(out, "| 1 | Magkano cash natin? | Magkano cash natin | qwen3-asr-flash | 3 | 0.0075 |") {
		t.Fatalf("unexpected row:\n%s", out)
	}
	if !strings.Contains(out, "**Totals:** 1 clips") {
		t.Fatal("missing totals")
	}
}

func TestRenderD10Markdown_fixture(t *testing.T) {
	out := RenderD10Markdown([]RunRow{{
		RunID:       42,
		Question:    "Magkano cash natin?",
		AnswerShort: "May ₱1,000 cash.",
		Mode:        "ops",
		ToolsUsed:   "get_financial_health",
		TokensIn:    100,
		TokensOut:   50,
		LatencySec:  2.3,
		CostPHP:     0.12,
	}})
	if !strings.Contains(out, "| 1 | Magkano cash natin? | | May ₱1,000 cash. | ops | get_financial_health |") {
		t.Fatalf("unexpected row:\n%s", out)
	}
	if !strings.Contains(out, "| 42 |") {
		t.Fatal("missing run id")
	}
}

func TestReplacePreflightBlocks(t *testing.T) {
	in := "before\n<!-- BAIKO-EVAL:P41:BEGIN -->\nold\n<!-- BAIKO-EVAL:P41:END -->\nmid\n<!-- BAIKO-EVAL:D10:BEGIN -->\nold2\n<!-- BAIKO-EVAL:D10:END -->\nafter"
	got := ReplacePreflightBlocks(in, "new-p41", "new-d10")
	if strings.Contains(got, "old\n") || strings.Contains(got, "old2") {
		t.Fatalf("stale content: %s", got)
	}
	if !strings.Contains(got, "new-p41") || !strings.Contains(got, "new-d10") {
		t.Fatal("missing new blocks")
	}
}