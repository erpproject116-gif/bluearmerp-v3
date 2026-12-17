package copilot

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/helpassistant"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/aibudget"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/dashscope"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

const (
	maxVoiceBytes       = 512 << 10 // ~512 KiB ≈ 30s of typical browser opus
	maxVoiceSecondsHard = 30
	defaultASRModel     = "qwen3-asr-flash"
)

func postVoiceTranscribe(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireCopilotEnabled(w, r, pool, tu) {
			return
		}
		if !requireCopilotUseRead(w, r, pool, tu) {
			return
		}
		s := LoadSettings(r.Context(), pool, tu.TenantID)
		if !s.VoiceEnabled {
			response.Err(w, http.StatusForbidden, "Voice messages are turned off for this company.", "ERR_VOICE_OFF")
			return
		}
		cfg := helpassistant.ConfigFromEnv()
		if !cfg.CopilotAvailable() {
			response.Err(w, http.StatusServiceUnavailable, "Baiko AI is not configured.", "ERR_HELP_AI_DISABLED")
			return
		}

		if err := r.ParseMultipartForm(maxVoiceBytes + (1 << 20)); err != nil {
			response.Err(w, http.StatusBadRequest, "Could not read the recording.", "ERR_BAD_REQUEST")
			return
		}
		file, header, err := r.FormFile("audio")
		if err != nil {
			response.Err(w, http.StatusBadRequest, "Attach an audio clip as field audio.", "ERR_BAD_REQUEST")
			return
		}
		defer file.Close()

		limited := io.LimitReader(file, maxVoiceBytes+1)
		raw, err := io.ReadAll(limited)
		if err != nil {
			response.Err(w, http.StatusBadRequest, "Could not read the recording.", "ERR_BAD_REQUEST")
			return
		}
		// Drop audio bytes from memory as soon as transcription finishes (defer clears).
		defer func() {
			for i := range raw {
				raw[i] = 0
			}
		}()
		if len(raw) == 0 {
			response.Err(w, http.StatusBadRequest, "That recording was empty. Try again.", "ERR_VOICE_EMPTY")
			return
		}
		if len(raw) > maxVoiceBytes {
			response.Err(w, http.StatusBadRequest, "That recording is too large. Keep it under 30 seconds.", "ERR_VOICE_TOO_LARGE")
			return
		}

		if !allowCopilotRate(r.Context(), pool, tu.TenantID, tu.AppUserID, "voice") {
			response.Err(w, http.StatusTooManyRequests, "Too many voice requests. Wait a minute and try again, or type.", "ERR_RATE_LIMIT")
			return
		}

		seconds, derr := measureVoiceClip(raw, header.Header.Get("Content-Type"), header.Filename)
		unreadable := errors.Is(derr, errVoiceDurationUnreadable)
		if derr != nil && !unreadable {
			msg := "Couldn't read that recording. Please type instead."
			code := "ERR_VOICE_DURATION"
			switch derr {
			case errVoiceTooLong:
				msg = "Keep voice messages under 30 seconds."
				code = "ERR_VOICE_TOO_LONG"
			case errVoiceSilent:
				msg = "No speech heard. Try again closer to the mic."
				code = "ERR_VOICE_EMPTY"
			}
			response.Err(w, http.StatusBadRequest, msg, code)
			return
		}
		if unreadable {
			// Reserve full hard cap against daily budgets until ASR reports usage.seconds.
			seconds = maxVoiceSecondsHard
		}

		tenantUsed, userUsed, uerr := voiceSecondsToday(r.Context(), pool, tu.TenantID, tu.AppUserID)
		if uerr != nil {
			response.Err(w, http.StatusInternalServerError, "Could not check voice limits. Typing still works.", "ERR_INTERNAL")
			return
		}
		if voiceWouldExceedCap(tenantUsed, seconds, s.EffectiveDailyVoiceSeconds()) {
			response.Err(w, http.StatusTooManyRequests, "Company voice limit reached for today. Typing still works.", "ERR_VOICE_CAP")
			return
		}
		if voiceWouldExceedCap(userUsed, seconds, s.EffectiveUserDailyVoiceSeconds()) {
			response.Err(w, http.StatusTooManyRequests, "Your voice limit for today is reached. Typing still works.", "ERR_VOICE_CAP")
			return
		}

		format := audioFormat(header.Header.Get("Content-Type"), header.Filename)
		model := strings.TrimSpace(os.Getenv("DASHSCOPE_ASR_MODEL"))
		if model == "" {
			model = defaultASRModel
		}

		lim := aibudget.LimitsFromValues(
			s.EffectiveDailyTokenBudget(),
			s.EffectiveUserDailyTokenBudget(),
			s.EffectiveMonthlyPesoBudget(),
			s.EffectiveDailyVoiceSeconds(),
			s.EffectiveUserDailyVoiceSeconds(),
		)
		clipPHP := EstimateVoiceCostPHP(seconds, model)
		if err := aibudget.CheckMonthPesoBeforeSpend(r.Context(), pool, tu.TenantID, lim, clipPHP); err != nil {
			if errors.Is(err, aibudget.ErrMonthPeso) {
				response.Err(w, http.StatusTooManyRequests, "Baiko AI is paused for today. You can still browse help articles.", "ERR_COPILOT_CAP")
				return
			}
			response.Err(w, http.StatusInternalServerError, "Could not check voice limits. Typing still works.", "ERR_INTERNAL")
			return
		}

		text, asrSec, err := transcribeWithDashScope(r.Context(), cfg, model, raw, format, tu.TenantID)
		if err != nil {
			response.Err(w, http.StatusBadGateway, "Could not turn that recording into text. Try typing instead.", "ERR_VOICE_ASR")
			return
		}
		text = strings.TrimSpace(text)
		if text == "" {
			response.Err(w, http.StatusBadRequest, "No speech heard. Try again closer to the mic.", "ERR_VOICE_EMPTY")
			return
		}

		if unreadable {
			if asrSec > 0 {
				seconds = asrSec
			} else {
				seconds = maxVoiceSecondsHard
			}
			if seconds > maxVoiceSecondsHard {
				seconds = maxVoiceSecondsHard
			}
			clipPHP = EstimateVoiceCostPHP(seconds, model)
		}

		_, _ = pool.Exec(r.Context(), `
			insert into public.copilot_voice_usage (tenant_id, user_id, seconds, model, est_cost_php)
			values ($1, $2, $3, $4, $5)`, tu.TenantID, tu.AppUserID, seconds, model, clipPHP)
		maybeEmitBudgetAlerts(r.Context(), pool, tu.TenantID)

		writeOK(w, map[string]any{
			"text":    text,
			"seconds": seconds,
			"model":   model,
		}, "OK")
	}
}

func voiceWouldExceedCap(used, clip, cap int) bool {
	return used+clip > cap
}

func audioFormat(contentType, filename string) string {
	s := strings.ToLower(contentType + " " + filename)
	switch {
	case strings.Contains(s, "wav"):
		return "wav"
	case strings.Contains(s, "mp3"), strings.Contains(s, "mpeg"):
		return "mp3"
	case strings.Contains(s, "ogg"):
		return "ogg"
	case strings.Contains(s, "mp4"), strings.Contains(s, "m4a"):
		return "mp4"
	default:
		return "webm"
	}
}

func audioMIME(format string) string {
	switch format {
	case "wav":
		return "audio/wav"
	case "mp3":
		return "audio/mpeg"
	case "ogg":
		return "audio/ogg"
	case "mp4":
		return "audio/mp4"
	default:
		return "audio/webm"
	}
}

func voiceSecondsToday(ctx context.Context, pool *pgxpool.Pool, tenantID, userID int64) (tenantUsed, userUsed int, err error) {
	err = pool.QueryRow(ctx, `
		select
		  coalesce((
		    select sum(seconds)::int from public.copilot_voice_usage
		    where tenant_id = $1
		      and (created_at at time zone 'Asia/Manila')::date = (now() at time zone 'Asia/Manila')::date
		  ), 0),
		  coalesce((
		    select sum(seconds)::int from public.copilot_voice_usage
		    where tenant_id = $1 and user_id = $2
		      and (created_at at time zone 'Asia/Manila')::date = (now() at time zone 'Asia/Manila')::date
		  ), 0)`, tenantID, userID).Scan(&tenantUsed, &userUsed)
	return
}

type asrChatRequest struct {
	Model      string       `json:"model"`
	Messages   []asrMessage `json:"messages"`
	ASROptions *asrOptions  `json:"asr_options,omitempty"`
}

type asrOptions struct {
	EnableITN bool `json:"enable_itn"`
}

type asrMessage struct {
	Role    string `json:"role"`
	Content any    `json:"content"`
}

type asrAudioPart struct {
	Type       string        `json:"type"`
	InputAudio asrInputAudio `json:"input_audio"`
}

type asrInputAudio struct {
	Data string `json:"data"`
}

type asrChatResponse struct {
	Choices []struct {
		Message struct {
			Content string `json:"content"`
		} `json:"message"`
	} `json:"choices"`
	Usage *struct {
		Seconds int `json:"seconds"`
	} `json:"usage"`
	Error *struct {
		Code    string `json:"code"`
		Message string `json:"message"`
	} `json:"error"`
}

func transcribeWithDashScope(ctx context.Context, cfg helpassistant.Config, model string, audio []byte, format string, tenantID int64) (string, int, error) {
	client := cfg.NewDashScopeClient()
	if !client.Enabled() {
		return "", 0, fmt.Errorf("DASHSCOPE_API_KEY not configured")
	}
	b64 := base64.StdEncoding.EncodeToString(audio)
	dataURI := "data:" + audioMIME(format) + ";base64," + b64
	payload := asrChatRequest{
		Model: model,
		Messages: []asrMessage{{
			Role: "user",
			Content: []asrAudioPart{{
				Type: "input_audio",
				InputAudio: asrInputAudio{
					Data: dataURI,
				},
			}},
		}},
		ASROptions: &asrOptions{EnableITN: false},
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return "", 0, err
	}
	base := dashscope.NormalizeBaseURL(client.BaseURL)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, base+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return "", 0, err
	}
	req.Header.Set("Authorization", "Bearer "+client.APIKey)
	req.Header.Set("Content-Type", "application/json")

	httpClient := &http.Client{Timeout: 60 * time.Second}
	res, err := httpClient.Do(req)
	if err != nil {
		log.Printf("copilot voice ASR tenant=%d transport_err=1", tenantID)
		return "", 0, err
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(res.Body, 2<<20))
	var parsed asrChatResponse
	_ = json.Unmarshal(raw, &parsed)
	if res.StatusCode >= 300 {
		code, msg := asrErrorFields(parsed, raw)
		log.Printf("copilot voice ASR tenant=%d status=%d code=%s msg=%s", tenantID, res.StatusCode, code, truncateASRLog(msg))
		return "", 0, fmt.Errorf("dashscope ASR HTTP %d", res.StatusCode)
	}
	if parsed.Error != nil && parsed.Error.Message != "" {
		log.Printf("copilot voice ASR tenant=%d status=%d code=%s msg=%s", tenantID, res.StatusCode, parsed.Error.Code, truncateASRLog(parsed.Error.Message))
		return "", 0, fmt.Errorf("dashscope ASR: %s", parsed.Error.Code)
	}
	if len(parsed.Choices) == 0 {
		log.Printf("copilot voice ASR tenant=%d status=%d code=empty_choices msg=", tenantID, res.StatusCode)
		return "", 0, fmt.Errorf("dashscope ASR: empty choices")
	}
	asrSec := 0
	if parsed.Usage != nil {
		asrSec = parsed.Usage.Seconds
	}
	return parsed.Choices[0].Message.Content, asrSec, nil
}

func asrErrorFields(parsed asrChatResponse, raw []byte) (code, msg string) {
	if parsed.Error != nil {
		return parsed.Error.Code, parsed.Error.Message
	}
	msg = strings.TrimSpace(string(raw))
	return "", msg
}

func truncateASRLog(s string) string {
	s = strings.TrimSpace(s)
	if len(s) > 300 {
		return s[:300]
	}
	return s
}
