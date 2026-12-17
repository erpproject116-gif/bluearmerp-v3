package copilot

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
)

// askEventSink receives AG-UI-style ask progress events (P1.11).
type askEventSink interface {
	Emit(event string, payload any)
}

type sseAskSink struct {
	w       http.ResponseWriter
	flusher http.Flusher
}

func (s sseAskSink) Emit(event string, payload any) {
	b, _ := json.Marshal(payload)
	fmt.Fprintf(s.w, "event: %s\ndata: %s\n\n", event, b)
	s.flusher.Flush()
}

type noopAskSink struct{}

func (noopAskSink) Emit(string, any) {}

func wantsAskStream(r *http.Request, body askBody) bool {
	if body.Stream {
		return true
	}
	accept := strings.ToLower(r.Header.Get("Accept"))
	return strings.Contains(accept, "text/event-stream")
}

func writeAskSSEHeaders(w http.ResponseWriter) (askEventSink, bool) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		return nil, false
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)
	return sseAskSink{w: w, flusher: flusher}, true
}

func emitAskResultEvents(sink askEventSink, res askResult, usage map[string]any) {
	if sink == nil {
		return
	}
	// Live tool steps already flushed during the agent loop; emit leftover notice/answer steps only.
	for i, st := range res.Steps {
		if st.Kind == "tool" {
			continue
		}
		seq := i + 1
		sink.Emit("step_started", map[string]any{
			"seq": seq, "kind": st.Kind, "tool": st.Tool, "label": st.Label,
		})
		sink.Emit("step_done", map[string]any{
			"seq": seq, "ok": true, "label": st.Label, "detail": st.Detail,
		})
	}
	if res.Clarify != nil {
		choices := make([]map[string]string, 0, len(res.Clarify.Choices))
		for i, c := range res.Clarify.Choices {
			choices = append(choices, map[string]string{
				"id": fmt.Sprintf("%d", i+1), "label": c,
			})
		}
		sink.Emit("clarify", map[string]any{
			"question": res.Clarify.Question, "choices": choices, "allow_free_text": true,
		})
	}
	if msg := strings.TrimSpace(res.Message); msg != "" && res.Clarify == nil {
		// One delta keeps clients simple; token streaming can come later.
		sink.Emit("text_delta", map[string]string{"delta": msg})
	}
	if res.ActionDraft != nil {
		sink.Emit("draft", map[string]any{
			"draft_id": res.ActionDraft.DraftID,
			"type":     res.ActionDraft.Type,
			"summary":  res.ActionDraft.Summary,
			"reason":   res.ActionDraft.Reason,
			"evidence": res.ActionDraft.Evidence,
			"payload_preview": map[string]any{
				"type": res.ActionDraft.Type,
			},
		})
	}
	if len(res.Sources) > 0 {
		rows := make([]map[string]any, 0, len(res.Sources))
		for _, s := range res.Sources {
			rows = append(rows, map[string]any{"label": s.Label, "tool": s.Tool, "detail": s.Detail})
		}
		sink.Emit("sources", rows)
	}
	status := "ok"
	if res.Clarify != nil {
		status = "clarify"
	}
	finished := map[string]any{
		"status":         status,
		"usage":          usage,
		"model":          res.Model,
		"prompt_version": OpsSystemPromptVersion,
		"result":         res,
	}
	if res.RunID != nil && *res.RunID > 0 {
		finished["run_id"] = *res.RunID
	}
	sink.Emit("run_finished", finished)
}
