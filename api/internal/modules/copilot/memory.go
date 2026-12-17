package copilot

import (
	"context"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/llm"
)

const maxMemoryTurns = 8

// SessionMemory is the rolling chat context for the agent loop (P1.6).
type SessionMemory struct {
	Summary  string
	Messages []llm.Message
}

// LoadSessionMemory returns the session summary + last N turns (masked by caller).
func LoadSessionMemory(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, sessionID *int64) SessionMemory {
	out := SessionMemory{}
	if pool == nil || sessionID == nil || *sessionID <= 0 {
		return out
	}
	var summary string
	err := pool.QueryRow(ctx, `
		select coalesce(summary, '')
		from public.copilot_sessions
		where id = $1 and tenant_id = $2 and user_id = $3`,
		*sessionID, tu.TenantID, tu.AppUserID).Scan(&summary)
	if err != nil {
		return out
	}
	out.Summary = strings.TrimSpace(summary)

	rows, err := pool.Query(ctx, `
		select role, coalesce(content, '')
		from public.copilot_messages
		where session_id = $1 and tenant_id = $2 and role in ('user','assistant')
		order by id desc
		limit $3`, *sessionID, tu.TenantID, maxMemoryTurns*2)
	if err != nil {
		return out
	}
	defer rows.Close()
	type turn struct{ role, content string }
	var rev []turn
	for rows.Next() {
		var t turn
		if rows.Scan(&t.role, &t.content) == nil {
			rev = append(rev, t)
		}
	}
	for i := len(rev) - 1; i >= 0; i-- {
		out.Messages = append(out.Messages, llm.Message{Role: rev[i].role, Content: rev[i].content})
	}
	return out
}

// SaveSessionSummary updates the rolling summary after a successful ask.
func SaveSessionSummary(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, sessionID *int64, summary string) {
	if pool == nil || sessionID == nil || *sessionID <= 0 {
		return
	}
	summary = strings.TrimSpace(summary)
	if len(summary) > 2000 {
		summary = summary[:2000] + "…"
	}
	_, _ = pool.Exec(ctx, `
		update public.copilot_sessions
		set summary = $4, updated_at = now()
		where id = $1 and tenant_id = $2 and user_id = $3`,
		*sessionID, tu.TenantID, tu.AppUserID, summary)
}

// BuildHistoryMessages prepares LLM history from memory (summary + last turns).
func BuildHistoryMessages(mem SessionMemory, maskLevel string) []llm.Message {
	var out []llm.Message
	if s := strings.TrimSpace(mem.Summary); s != "" {
		out = append(out, llm.Message{
			Role:    "system",
			Content: "Earlier chat summary (masked):\n" + MaskText(maskLevel, s),
		})
	}
	// Keep last turns only (already capped by LoadSessionMemory).
	for _, m := range mem.Messages {
		content, _ := m.Content.(string)
		out = append(out, llm.Message{
			Role:    m.Role,
			Content: MaskText(maskLevel, content),
		})
	}
	return out
}

// RollSummary appends the latest Q&A into a short rolling summary string.
func RollSummary(prev, query, answer string) string {
	chunk := fmt.Sprintf("User: %s\nBaiko: %s", strings.TrimSpace(query), strings.TrimSpace(answer))
	if len(chunk) > 800 {
		chunk = chunk[:800] + "…"
	}
	prev = strings.TrimSpace(prev)
	if prev == "" {
		return chunk
	}
	combined := prev + "\n---\n" + chunk
	if len(combined) > 1800 {
		combined = combined[len(combined)-1800:]
	}
	return combined
}
