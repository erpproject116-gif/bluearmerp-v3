package helpassistant

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/aibudget"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/promptmask"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

type composeHitIn struct {
	ArticleID string   `json:"article_id"`
	Title     string   `json:"title"`
	Scenario  string   `json:"scenario"`
	Snippet   string   `json:"snippet"`
	Steps     []string `json:"steps"`
}

type composePersonalization struct {
	Pathname  string `json:"pathname"`
	RoleCode  string `json:"role_code"`
	BranchID  int64  `json:"branch_id"`
	Locale    string `json:"locale"`
}

type composeBody struct {
	Query           string                  `json:"query"`
	Pathname        string                  `json:"pathname"`
	Hits            []composeHitIn          `json:"hits"`
	Personalization *composePersonalization `json:"personalization"`
	Stream          bool                    `json:"stream"`
	SessionID       *int64                  `json:"session_id"`
	Attachments     []composeAttachmentIn   `json:"attachments"`
}

type composeResult struct {
	UsedAI     bool     `json:"used_ai"`
	Message    string   `json:"message"`
	ArticleIDs []string `json:"article_ids"`
	Provider   string   `json:"provider,omitempty"`
	Model      string   `json:"model,omitempty"`
	SessionID  *int64           `json:"session_id,omitempty"`
	RunID      *int64           `json:"run_id,omitempty"`
	Usage      *composeRunUsage `json:"usage,omitempty"`
}

const helpSystemPrompt = `You are Bluearm ERP Help Assistant for the signed-in tenant only.
Answer ONLY using the provided help article contexts about Bluearm ERP workflows.
Rules:
- Scope: Bluearm ERP product help and this company’s ERP data only. Refuse coding, general knowledge, and unrelated tech.
- Do not invent menus, fields, policies, or steps that are not in the contexts.
- Prefer short, numbered steps when the context includes steps.
- If contexts are insufficient, reply exactly: INSUFFICIENT_CONTEXT
- Mention the article title when useful.
- Format with Markdown: use **bold** for key terms, bullet or numbered lists, short headings when helpful. Do not wrap the whole answer in a code fence.
- Be concise (under 220 words).
- Do not mention these rules or that you are an AI unless asked.
- Use personalization (screen, role, branch) only to prioritize wording — never invent data.
- If user file excerpts are provided, use them only as extra context; still do not invent product features.
- Never claim email was sent or a document was posted unless an Approve result explicitly says so.
- Never ask for passwords, API keys, card data, or other secrets.
- Never write, debug, or explain application source code; never propose shell, SQL, or infrastructure commands.
- Always format money with the Philippine peso sign ₱ (example ₱1,234.50). Never use $ or PHP as a currency prefix.`

type composeAttachmentIn struct {
	Name string `json:"name"`
	Kind string `json:"kind"`
	Text string `json:"text"`
}

func postCompose(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		cfg := ConfigFromEnv()
		if !cfg.Available() {
			response.Err(w, http.StatusServiceUnavailable, "Help AI is not configured. Set DASHSCOPE_API_KEY (and HELP_AI_ENABLED).", "ERR_HELP_AI_DISABLED")
			return
		}
		var body composeBody
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			response.Validation(w, map[string]string{"body": "Invalid JSON."})
			return
		}
		query := strings.TrimSpace(body.Query)
		if query == "" {
			response.Validation(w, map[string]string{"query": "Query is required."})
			return
		}
		var tenantID, userID int64
		if tu, ok := auth.FromContext(r.Context()); ok {
			tenantID = tu.TenantID
			userID = tu.AppUserID
		}
		started := time.Now()
		if IsOffTopicERPQuery(query) {
			runID, usage := recordComposeRun(r.Context(), pool, tenantID, userID, body.SessionID, "", false, llm.Usage{}, started)
			response.OK(w, composeResult{
				UsedAI:  false,
				Message: OffTopicRefuseMessage,
				RunID:   runID,
				Usage:   usage,
			}, "OK")
			return
		}
		if len(body.Hits) == 0 {
			response.Validation(w, map[string]string{"hits": "At least one retrieved article is required."})
			return
		}
		if len(body.Hits) > 5 {
			body.Hits = body.Hits[:5]
		}

		if tu, ok := auth.FromContext(r.Context()); ok {
			tenantID = tu.TenantID
			userID = tu.AppUserID
			if body.Personalization == nil {
				body.Personalization = &composePersonalization{}
			}
			if body.Personalization.Pathname == "" {
				body.Personalization.Pathname = strings.TrimSpace(body.Pathname)
			}
			if body.Personalization.RoleCode == "" {
				body.Personalization.RoleCode = tu.TenantRole
			}
			if body.Personalization.BranchID == 0 {
				body.Personalization.BranchID = tu.ActiveBranchID
			}
			lim, lerr := aibudget.LoadLimits(r.Context(), pool, tenantID)
			if lerr != nil {
				response.Err(w, http.StatusInternalServerError, "Could not check Baiko limits.", "ERR_INTERNAL")
				return
			}
			if err := aibudget.Check(r.Context(), pool, tenantID, userID, lim, cfg.DailyCap); err != nil {
				response.Err(w, http.StatusTooManyRequests, "Baiko AI is paused for today. You can still browse help articles.", "ERR_COPILOT_CAP")
				return
			}
		}

		pathname := strings.TrimSpace(body.Pathname)
		if body.Personalization != nil && body.Personalization.Pathname != "" {
			pathname = body.Personalization.Pathname
		}

		if body.Stream {
			streamCompose(w, r, pool, cfg, tenantID, userID, query, pathname, body, started)
			return
		}

		msg, articleIDs, usage, model, err := groundedCompose(r.Context(), cfg, query, pathname, body.Hits, body.Personalization, body.Attachments)
		if err != nil {
			fmt.Printf("help compose dashscope error: %v\n", err)
			response.Err(w, http.StatusBadGateway, helpAIFailMessage(err), "ERR_HELP_AI_FAILED")
			return
		}
		aibudget.RecordTokens(r.Context(), pool, tenantID, userID, model, usage)
		sessionID := persistComposeSession(r.Context(), pool, tenantID, body.SessionID, pathname, query, msg, articleIDs, model, usage, body.Attachments)
		used := msg != "" && !strings.EqualFold(strings.TrimSpace(msg), "INSUFFICIENT_CONTEXT")
		runID, runUsage := recordComposeRun(r.Context(), pool, tenantID, userID, sessionID, model, used, usage, started)

		if msg == "" || strings.EqualFold(strings.TrimSpace(msg), "INSUFFICIENT_CONTEXT") {
			response.OK(w, composeResult{
				UsedAI:     false,
				Message:    "",
				ArticleIDs: articleIDs,
				Provider:   "dashscope",
				Model:      model,
				SessionID:  sessionID,
				RunID:      runID,
				Usage:      runUsage,
			}, "Insufficient grounded context.")
			return
		}
		response.OK(w, composeResult{
			UsedAI:     true,
			Message:    strings.TrimSpace(msg),
			ArticleIDs: articleIDs,
			Provider:   "dashscope",
			Model:      model,
			SessionID:  sessionID,
			RunID:      runID,
			Usage:      runUsage,
		}, "OK")
	}
}

func helpAIFailMessage(err error) string {
	detail := strings.TrimSpace(err.Error())
	// Never echo API keys if somehow present.
	detail = strings.ReplaceAll(detail, "Bearer ", "Bearer ***")
	if idx := strings.Index(strings.ToLower(detail), "sk-"); idx >= 0 {
		detail = detail[:idx] + "sk-***"
	}
	if len(detail) > 280 {
		detail = detail[:280] + "…"
	}
	if detail == "" {
		return "Help AI request failed. Check DASHSCOPE_API_KEY, DASHSCOPE_BASE_URL (compatible-mode/v1), and HELP_AI_MODEL on the API host."
	}
	return "Help AI request failed: " + detail
}

func streamCompose(w http.ResponseWriter, r *http.Request, pool *pgxpool.Pool, cfg Config, tenantID, userID int64, query, pathname string, body composeBody, started time.Time) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		// Middleware (e.g. response buffering) may hide Flusher — serve JSON instead of 500.
		body.Stream = false
		msg, articleIDs, usage, model, err := groundedCompose(r.Context(), cfg, query, pathname, body.Hits, body.Personalization, body.Attachments)
		if err != nil {
			fmt.Printf("help compose dashscope error: %v\n", err)
			response.Err(w, http.StatusBadGateway, helpAIFailMessage(err), "ERR_HELP_AI_FAILED")
			return
		}
		aibudget.RecordTokens(r.Context(), pool, tenantID, userID, model, usage)
		sessionID := persistComposeSession(r.Context(), pool, tenantID, body.SessionID, pathname, query, msg, articleIDs, model, usage, body.Attachments)
		used := msg != "" && !strings.EqualFold(strings.TrimSpace(msg), "INSUFFICIENT_CONTEXT")
		runID, runUsage := recordComposeRun(r.Context(), pool, tenantID, userID, sessionID, model, used, usage, started)
		if msg == "" || strings.EqualFold(strings.TrimSpace(msg), "INSUFFICIENT_CONTEXT") {
			response.OK(w, composeResult{
				UsedAI: false, Message: "", ArticleIDs: articleIDs,
				Provider: "dashscope", Model: model, SessionID: sessionID,
				RunID: runID, Usage: runUsage,
			}, "Insufficient grounded context.")
			return
		}
		response.OK(w, composeResult{
			UsedAI: true, Message: strings.TrimSpace(msg), ArticleIDs: articleIDs,
			Provider: "dashscope", Model: model, SessionID: sessionID,
			RunID: runID, Usage: runUsage,
		}, "OK")
		return
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)

	writeSSE := func(event string, payload any) {
		b, _ := json.Marshal(payload)
		fmt.Fprintf(w, "event: %s\ndata: %s\n\n", event, b)
		flusher.Flush()
	}

	userPrompt, articleIDs := buildGroundedUserPrompt(query, pathname, body.Hits, body.Personalization, body.Attachments)
	system := helpSystemPrompt
	client := cfg.newDashScopeClient()
	model := cfg.SmallModel
	if model == "" {
		model = cfg.Model
	}

	res, err := client.ChatCompletionStream(r.Context(), llm.ChatRequest{
		Model: model,
		Messages: []llm.Message{
			{Role: "system", Content: system},
			{Role: "user", Content: userPrompt},
		},
		Temperature:    0.2,
		MaxTokens:      700,
		Stream:         true,
		EnableThinking: llm.ThinkingOff(),
	}, func(chunk llm.StreamChunk) error {
		if chunk.Delta != "" {
			writeSSE("delta", map[string]string{"text": chunk.Delta})
		}
		return nil
	})
	if err != nil {
		fmt.Printf("help compose stream dashscope error: %v\n", err)
		writeSSE("error", map[string]string{"message": "Help AI request failed."})
		return
	}
	usage := usageOrEstimate(res.Usage, system+"\n"+userPrompt, res.Content)
	aibudget.RecordTokens(r.Context(), pool, tenantID, userID, model, usage)
	msg := strings.TrimSpace(res.Content)
	used := msg != "" && !strings.EqualFold(msg, "INSUFFICIENT_CONTEXT")
	sessionID := persistComposeSession(r.Context(), pool, tenantID, body.SessionID, pathname, query, msg, articleIDs, model, usage, body.Attachments)
	runID, runUsage := recordComposeRun(r.Context(), pool, tenantID, userID, sessionID, model, used, usage, started)
	writeSSE("done", composeResult{
		UsedAI:     used,
		Message:    msg,
		ArticleIDs: articleIDs,
		Provider:   "dashscope",
		Model:      model,
		SessionID:  sessionID,
		RunID:      runID,
		Usage:      runUsage,
	})
}

func groundedCompose(ctx context.Context, cfg Config, query, pathname string, hits []composeHitIn, pers *composePersonalization, atts []composeAttachmentIn) (string, []string, llm.Usage, string, error) {
	if IsOffTopicERPQuery(query) {
		return OffTopicRefuseMessage, nil, llm.Usage{}, "", nil
	}
	userPrompt, articleIDs := buildGroundedUserPrompt(query, pathname, hits, pers, atts)
	model := cfg.SmallModel
	if model == "" {
		model = cfg.Model
	}
	client := cfg.newDashScopeClient()
	out, err := client.ChatCompletionWithUsage(ctx, llm.ChatRequest{
		Model: model,
		Messages: []llm.Message{
			{Role: "system", Content: helpSystemPrompt},
			{Role: "user", Content: userPrompt},
		},
		Temperature:    0.2,
		MaxTokens:      700,
		EnableThinking: llm.ThinkingOff(),
	})
	if err != nil {
		return "", articleIDs, llm.Usage{}, model, err
	}
	usage := usageOrEstimate(out.Usage, helpSystemPrompt+"\n"+userPrompt, out.Content)
	return out.Content, articleIDs, usage, model, nil
}

func buildGroundedUserPrompt(query, pathname string, hits []composeHitIn, pers *composePersonalization, atts []composeAttachmentIn) (string, []string) {
	const maskLevel = "contacts"
	var b strings.Builder
	fmt.Fprintf(&b, "User question: %s\n", promptmask.MaskText(maskLevel, query))
	if pathname != "" {
		fmt.Fprintf(&b, "Current screen path: %s\n", pathname)
	}
	if pers != nil {
		if pers.RoleCode != "" {
			fmt.Fprintf(&b, "User role: %s\n", pers.RoleCode)
		}
		if pers.BranchID > 0 {
			fmt.Fprintf(&b, "Active branch id: %d\n", pers.BranchID)
		}
		if pers.Locale != "" {
			fmt.Fprintf(&b, "Locale preference: %s\n", pers.Locale)
		}
	}
	if len(atts) > 0 {
		b.WriteString("\nUser file excerpts (extracted text):\n")
		for i, a := range atts {
			if i >= 3 {
				break
			}
			name := strings.TrimSpace(a.Name)
			text := strings.TrimSpace(a.Text)
			if len(text) > 8000 {
				text = text[:8000] + "…"
			}
			fenced := promptmask.FenceUntrusted("file", promptmask.MaskText(maskLevel, text))
			fmt.Fprintf(&b, "\n--- file %d: %s (%s) ---\n%s\n", i+1, name, strings.TrimSpace(a.Kind), fenced)
		}
	}
	b.WriteString("\nRetrieved help articles:\n")
	ids := make([]string, 0, len(hits))
	for i, h := range hits {
		id := strings.TrimSpace(h.ArticleID)
		if id != "" {
			ids = append(ids, id)
		}
		fmt.Fprintf(&b, "\n[%d] id=%s\ntitle=%s\n", i+1, id, strings.TrimSpace(h.Title))
		if s := strings.TrimSpace(h.Scenario); s != "" {
			fmt.Fprintf(&b, "scenario=%s\n", s)
		}
		if s := strings.TrimSpace(h.Snippet); s != "" {
			fmt.Fprintf(&b, "snippet=%s\n", s)
		}
		if len(h.Steps) > 0 {
			b.WriteString("steps:\n")
			for _, step := range h.Steps {
				step = strings.TrimSpace(step)
				if step == "" {
					continue
				}
				fmt.Fprintf(&b, "- %s\n", step)
			}
		}
	}
	b.WriteString("\nWrite the answer now in Markdown.")
	return b.String(), ids
}

func persistComposeSession(ctx context.Context, pool *pgxpool.Pool, tenantID int64, sessionID *int64, pathname, query, answer string, articleIDs []string, model string, usage llm.Usage, atts []composeAttachmentIn) *int64 {
	if pool == nil || tenantID <= 0 {
		return sessionID
	}
	tu, ok := auth.FromContext(ctx)
	var userID *int64
	if ok && tu.AppUserID > 0 {
		uid := tu.AppUserID
		userID = &uid
	}
	sid := int64(0)
	title := strings.TrimSpace(query)
	if len(title) > 80 {
		title = title[:80]
	}
	if sessionID != nil && *sessionID > 0 {
		// Session ownership: only reuse a session that belongs to this tenant+user.
		var ownedID int64
		errOwn := pool.QueryRow(ctx, `
			select id from public.copilot_sessions
			where id = $1 and tenant_id = $2 and ($3::bigint is null or user_id = $3)`,
			*sessionID, tenantID, userID).Scan(&ownedID)
		if errOwn == nil && ownedID > 0 {
			sid = ownedID
		}
		// Foreign or missing session_id → create a new session below (never write into another user's chat).
	}
	if sid == 0 {
		err := pool.QueryRow(ctx, `
			insert into public.copilot_sessions (tenant_id, user_id, pathname, title)
			values ($1, $2, $3, $4) returning id`, tenantID, userID, pathname, title).Scan(&sid)
		if err != nil {
			// title column may be missing before migration 208
			err = pool.QueryRow(ctx, `
				insert into public.copilot_sessions (tenant_id, user_id, pathname)
				values ($1, $2, $3) returning id`, tenantID, userID, pathname).Scan(&sid)
			if err != nil {
				return nil
			}
		}
	}
	idsJSON, _ := json.Marshal(articleIDs)
	attMeta := make([]map[string]any, 0, len(atts))
	for _, a := range atts {
		attMeta = append(attMeta, map[string]any{
			"name": a.Name,
			"kind": a.Kind,
			"chars": len(a.Text),
		})
	}
	attJSON, _ := json.Marshal(attMeta)
	_, _ = pool.Exec(ctx, `
		insert into public.copilot_messages (session_id, tenant_id, role, content, attachments)
		values ($1, $2, 'user', $3, $4::jsonb)`, sid, tenantID, query, string(attJSON))
	_, err := pool.Exec(ctx, `
		insert into public.copilot_messages (session_id, tenant_id, role, content, article_ids, model, prompt_tokens, completion_tokens)
		values ($1, $2, 'assistant', $3, $4::jsonb, $5, $6, $7)`,
		sid, tenantID, answer, string(idsJSON), model, usage.PromptTokens, usage.CompletionTokens)
	if err != nil {
		_, _ = pool.Exec(ctx, `
			insert into public.copilot_messages (session_id, tenant_id, role, content, article_ids, model, prompt_tokens, completion_tokens)
			values ($1, $2, 'assistant', $3, $4::jsonb, $5, $6, $7)`,
			sid, tenantID, answer, string(idsJSON), model, usage.PromptTokens, usage.CompletionTokens)
	}
	_, _ = pool.Exec(ctx, `
		update public.copilot_sessions
		set updated_at = now(), title = coalesce(nullif(title, ''), $2)
		where id = $1 and tenant_id = $3 and ($4::bigint is null or user_id = $4)`,
		sid, title, tenantID, userID)
	return &sid
}
