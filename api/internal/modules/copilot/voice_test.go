package copilot

import (
	"net/http"
	"net/http/httptest"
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

func TestEstimateVoiceSeconds(t *testing.T) {
	if got := estimateVoiceSeconds(0, "audio/webm", "x.webm"); got != 1 {
		t.Fatalf("empty bytes should estimate 1; got %d", got)
	}
	sec := estimateVoiceSeconds(24_000, "audio/webm", "x.webm")
	if sec < 1 {
		t.Fatalf("sec=%d", sec)
	}
}
