package copilot

import "testing"

func TestRunStatusForRecord_greetingFixed(t *testing.T) {
	st := runStatusForRecord("greeting", askResult{UsedAI: false, Model: ""})
	if st != "fixed" {
		t.Fatalf("got %q want fixed", st)
	}
}

func TestRunStatusForRecord_actionKeyword(t *testing.T) {
	st := runStatusForRecord("action", askResult{UsedAI: false, Model: "", Mode: "action"})
	if st != "keyword" {
		t.Fatalf("got %q want keyword", st)
	}
}

func TestRunStatusForRecord_modelOk(t *testing.T) {
	st := runStatusForRecord("ops", askResult{UsedAI: true, Model: "qwen-plus"})
	if st != "ok" {
		t.Fatalf("got %q want ok", st)
	}
}