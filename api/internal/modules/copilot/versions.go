package copilot

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

func getPromptVersions(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireBaikoAdmin(w, tu) {
			return
		}
		rows, err := pool.Query(r.Context(), `
			select id, name, version, status, left(body, 120), created_at::text
			from public.copilot_prompt_versions
			order by name, created_at desc`)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Could not load prompt versions.", "ERR_INTERNAL")
			return
		}
		defer rows.Close()
		out := []map[string]any{}
		for rows.Next() {
			var id int64
			var name, ver, st, preview, at string
			if rows.Scan(&id, &name, &ver, &st, &preview, &at) == nil {
				out = append(out, map[string]any{"id": id, "name": name, "version": ver, "status": st, "preview": preview, "created_at": at})
			}
		}
		writeOK(w, map[string]any{
			"items":            out,
			"embedded_ops":     OpsSystemPromptVersion,
			"embedded_glossary": GlossaryVersion,
		}, "OK")
	}
}

func postPromptRollback(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Unauthorized.", "ERR_UNAUTHORIZED")
			return
		}
		if !requireBaikoAdminWrite(w, tu) {
			return
		}
		var body struct {
			Name    string `json:"name"`
			Version string `json:"version"`
		}
		if json.NewDecoder(r.Body).Decode(&body) != nil {
			response.Validation(w, map[string]string{"body": "Invalid JSON."})
			return
		}
		name := strings.TrimSpace(body.Name)
		ver := strings.TrimSpace(body.Version)
		if name == "" || ver == "" {
			response.Validation(w, map[string]string{"version": "Name and version required."})
			return
		}
		tx, err := pool.Begin(r.Context())
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Could not start rollback.", "ERR_INTERNAL")
			return
		}
		defer tx.Rollback(r.Context())
		_, _ = tx.Exec(r.Context(), `update public.copilot_prompt_versions set status = 'retired' where name = $1 and status = 'active'`, name)
		ct, err := tx.Exec(r.Context(), `update public.copilot_prompt_versions set status = 'active' where name = $1 and version = $2`, name, ver)
		if err != nil || ct.RowsAffected() == 0 {
			response.Err(w, http.StatusNotFound, "Version not found.", "ERR_NOT_FOUND")
			return
		}
		_ = tx.Commit(r.Context())
		writeOK(w, map[string]any{"name": name, "version": ver, "status": "active"}, "Rolled back.")
	}
}

// ActivePromptVersion returns DB active version or the embedded const.
func ActivePromptVersion(ctx context.Context, pool *pgxpool.Pool, name string) string {
	if pool == nil {
		return OpsSystemPromptVersion
	}
	var ver string
	err := pool.QueryRow(ctx, `
		select version from public.copilot_prompt_versions
		where name = $1 and status = 'active' order by created_at desc limit 1`, name).Scan(&ver)
	if err != nil || ver == "" {
		return OpsSystemPromptVersion
	}
	return ver
}

// CompanyGlossaryBlock loads active company glossary terms (never cross-tenant).
func CompanyGlossaryBlock(ctx context.Context, pool *pgxpool.Pool, tenantID int64) string {
	if pool == nil || tenantID <= 0 {
		return ""
	}
	rows, err := pool.Query(ctx, `
		select term, meaning from public.copilot_glossary
		where status = 'active' and (tenant_id = $1)
		order by term limit 40`, tenantID)
	if err != nil {
		return ""
	}
	defer rows.Close()
	var b strings.Builder
	for rows.Next() {
		var term, meaning string
		if rows.Scan(&term, &meaning) == nil {
			b.WriteString("- ")
			b.WriteString(term)
			b.WriteString(" → ")
			b.WriteString(meaning)
			b.WriteByte('\n')
		}
	}
	if b.Len() == 0 {
		return ""
	}
	return "Company glossary:\n" + b.String()
}
