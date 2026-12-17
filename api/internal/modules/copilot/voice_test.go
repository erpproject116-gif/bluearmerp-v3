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
