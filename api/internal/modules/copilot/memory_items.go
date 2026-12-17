package copilot

import (
	"context"
	"encoding/json"
	"net/http"
	"regexp"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

var secretMemoryRe = regexp.MustCompile(`(?i)(password|passwd|api[_-]?key|secret|token|bearer\s+[a-z0-9._-]{12,}|(?:\d[ -]*?){13,19}|bank\s*account|cvv|pin\s*:)`)

type memoryItem struct {
	ID        int64  `json:"id"`
	Text      string `json:"text"`
	Scope     string `json:"scope"` // user | company
	CreatedAt string `json:"created_at,omitempty"`
}

func memoryLooksSecret(text string) bool {
	return secretMemoryRe.MatchString(text)
}

func listMemoryItems(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireCopilotUseRead(w, r, pool, tu) {
			return
		}
		rows, err := pool.Query(r.Context(), `
			select id, text,
			  case when user_id is null then 'company' else 'user' end,
			  to_char(created_at at time zone 'Asia/Manila', 'YYYY-MM-DD HH24:MI')
			from public.copilot_memory_items
			where tenant_id = $1
			  and (user_id = $2 or user_id is null)
			order by created_at desc
			limit 50`, tu.TenantID, tu.AppUserID)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Could not load remembered notes.", "ERR_INTERNAL")
			return
		}
		defer rows.Close()
		out := []memoryItem{}
		for rows.Next() {
			var m memoryItem
			if rows.Scan(&m.ID, &m.Text, &m.Scope, &m.CreatedAt) == nil {
				out = append(out, m)
			}
		}
		writeOK(w, map[string]any{"items": out}, "OK")
	}
}

func postMemoryItem(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireCopilotUseRead(w, r, pool, tu) {
			return
		}
		var body struct {
			Text       string `json:"text"`
			Scope      string `json:"scope"`
			SourceRunID *int64 `json:"source_run_id"`
			Confirm    bool   `json:"confirm"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			response.Validation(w, map[string]string{"body": "Invalid JSON."})
			return
		}
		if !body.Confirm {
			response.Validation(w, map[string]string{"confirm": "Confirm is required before saving."})
			return
		}
		text := strings.TrimSpace(body.Text)
		if text == "" {
			response.Validation(w, map[string]string{"text": "Text is required."})
			return
		}
		if len(text) > 300 {
			text = text[:300]
		}
		if memoryLooksSecret(text) {
			response.Validation(w, map[string]string{"text": "That looks like a secret. Baiko will not remember passwords, keys, or bank numbers."})
			return
		}
		scope := strings.ToLower(strings.TrimSpace(body.Scope))
		var userID any = tu.AppUserID
		if scope == "company" {
			if !tu.IsTenantOwner && !tu.HasPermission("user_management.users", auth.AccessWrite) {
				response.Err(w, http.StatusForbidden, "Only admins can save company-wide notes.", "ERR_FORBIDDEN")
				return
			}
			userID = nil
		}
		var id int64
		err := pool.QueryRow(r.Context(), `
			insert into public.copilot_memory_items (tenant_id, user_id, text, source_run_id, created_by_user_id)
			values ($1, $2, $3, $4, $5)
			returning id`,
			tu.TenantID, userID, text, body.SourceRunID, tu.AppUserID,
		).Scan(&id)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Could not save note.", "ERR_INTERNAL")
			return
		}
		writeOK(w, map[string]any{"id": id}, "Remembered.")
	}
}

func deleteMemoryItem(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireCopilotUseRead(w, r, pool, tu) {
			return
		}
		id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
		if id <= 0 {
			response.Validation(w, map[string]string{"id": "Invalid id."})
			return
		}
		ct, err := pool.Exec(r.Context(), `
			delete from public.copilot_memory_items
			where id = $1 and tenant_id = $2
			  and (user_id = $3 or (user_id is null and ($4 or $5)))`,
			id, tu.TenantID, tu.AppUserID, tu.IsTenantOwner, tu.HasPermission("user_management.users", auth.AccessWrite))
		if err != nil || ct.RowsAffected() == 0 {
			response.Err(w, http.StatusNotFound, "Note not found.", "ERR_NOT_FOUND")
			return
		}
		writeOK(w, map[string]any{"deleted": true}, "Deleted.")
	}
}

// LoadMemoryBullets returns up to 15 short memory lines for the agent prompt.
func LoadMemoryBullets(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser) string {
	if pool == nil {
		return ""
	}
	rows, err := pool.Query(ctx, `
		select text from public.copilot_memory_items
		where tenant_id = $1 and (user_id = $2 or user_id is null)
		order by created_at desc limit 15`, tu.TenantID, tu.AppUserID)
	if err != nil {
		return ""
	}
	defer rows.Close()
	var b strings.Builder
	n := 0
	for rows.Next() {
		var text string
		if rows.Scan(&text) != nil {
			continue
		}
		text = strings.TrimSpace(text)
		if text == "" || memoryLooksSecret(text) {
			continue
		}
		b.WriteString("- ")
		b.WriteString(text)
		b.WriteByte('\n')
		n++
		if b.Len() > 1000 {
			break
		}
	}
	if n == 0 {
		return ""
	}
	return "Remembered notes (user confirmed):\n" + b.String()
}
