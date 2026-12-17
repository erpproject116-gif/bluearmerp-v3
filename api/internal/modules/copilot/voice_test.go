package copilot

import (
	"net/http"
	"net/http/httptest"
	"net/url"
	"testing"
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
}

func TestEstimateVoiceCostPHP_positive(t *testing.T) {
	t.Setenv("BAIKO_USD_PHP_RATE", "64.05")
	cost := EstimateVoiceCostPHP(10, "qwen3-asr-flash")
	if cost <= 0 {
		t.Fatalf("expected positive cost, got %v", cost)
	}
}

func TestClientDeclaredVoiceSeconds_RejectsOver30s(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/", nil)
	req.Form = url.Values{"duration_ms": {"45000"}}
	if _, ok := clientDeclaredVoiceSeconds(req, 1000); ok {
		t.Fatal("45s must be rejected")
	}
}
