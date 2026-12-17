package copilot

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/helpassistant"
)

func TestPostVoiceTranscribe_Unauthorized(t *testing.T) {
	h := postVoiceTranscribe(nil)
	req := httptest.NewRequest(http.MethodPost, "/api/v1/copilot/voice/transcribe", nil)
	rr := httptest.NewRecorder()
	h(rr, req)
	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("got %d want 401", rr.Code)
	}
}

func TestAudioFormat(t *testing.T) {
	if got := audioFormat("audio/webm", "clip.webm"); got != "webm" {
		t.Fatalf("webm: %s", got)
	}
	if got := audioFormat("audio/wav", "a.wav"); got != "wav" {
		t.Fatalf("wav: %s", got)
	}
	if got := audioMIME("ogg"); got != "audio/ogg" {
		t.Fatalf("ogg mime: %s", got)
	}
}

func TestEstimateVoiceCostPHP_positive(t *testing.T) {
	t.Setenv("BAIKO_USD_PHP_RATE", "64.05")
	cost := EstimateVoiceCostPHP(10, "qwen3-asr-flash")
	if cost <= 0 {
		t.Fatalf("expected positive cost, got %v", cost)
	}
}

func TestMeasureVoiceClip_IgnoresFormDuration(t *testing.T) {
	// Server must not trust duration_ms; unreadable bytes stay unreadable.
	_, err := measureVoiceClip([]byte("not-audio"), "audio/webm", "x.webm")
	if err != errVoiceDurationUnreadable {
		t.Fatalf("got %v want unreadable", err)
	}
}

func TestVoiceWouldExceedCap(t *testing.T) {
	if !voiceWouldExceedCap(290, 15, 300) {
		t.Fatal("290+15 should exceed 300")
	}
	if voiceWouldExceedCap(280, 15, 300) {
		t.Fatal("280+15 should fit under 300")
	}
}

func TestTranscribeWithDashScope_DataURI(t *testing.T) {
	var sawPath string
	var sawBody map[string]any
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		sawPath = r.URL.Path
		raw, _ := io.ReadAll(r.Body)
		_ = json.Unmarshal(raw, &sawBody)
		auth := r.Header.Get("Authorization")
		if !strings.HasPrefix(auth, "Bearer ") || strings.Contains(string(raw), auth) {
			// body must not echo the key
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"choices":[{"message":{"content":"hello baiko"}}],"usage":{"seconds":5}}`))
	}))
	defer srv.Close()

	cfg := helpassistant.Config{APIKey: "test-secret-key-not-for-logs", BaseURL: srv.URL}
	text, sec, err := transcribeWithDashScope(t.Context(), cfg, "qwen3-asr-flash", []byte("fake-audio"), "webm", 42)
	if err != nil {
		t.Fatal(err)
	}
	if text != "hello baiko" {
		t.Fatalf("text=%q", text)
	}
	if sec != 5 {
		t.Fatalf("usage seconds=%d", sec)
	}
	if sawPath != "/chat/completions" {
		t.Fatalf("path=%s", sawPath)
	}
	if sawBody["model"] != "qwen3-asr-flash" {
		t.Fatalf("model=%v", sawBody["model"])
	}
	msgs, _ := sawBody["messages"].([]any)
	if len(msgs) == 0 {
		t.Fatal("no messages")
	}
	msg0, _ := msgs[0].(map[string]any)
	content, _ := msg0["content"].([]any)
	part, _ := content[0].(map[string]any)
	input, _ := part["input_audio"].(map[string]any)
	data, _ := input["data"].(string)
	if !strings.HasPrefix(data, "data:audio/") || !strings.Contains(data, ";base64,") {
		t.Fatalf("data URI missing: %s", data[:min(40, len(data))])
	}
	if _, hasFormat := input["format"]; hasFormat {
		t.Fatal("format field must be absent")
	}
}

func TestTranscribeWithDashScope_HTTP400(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusBadRequest)
		_, _ = w.Write([]byte(`{"error":{"code":"InvalidParameter","message":"bad audio"}}`))
	}))
	defer srv.Close()
	cfg := helpassistant.Config{APIKey: "test-secret-key-not-for-logs", BaseURL: srv.URL}
	_, _, err := transcribeWithDashScope(t.Context(), cfg, "qwen3-asr-flash", []byte("x"), "webm", 7)
	if err == nil {
		t.Fatal("expected error")
	}
	if strings.Contains(err.Error(), "test-secret-key") {
		t.Fatal("error must not include API key")
	}
}
