package quality

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/audit"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

type CapaRecord struct {
	ID             int64   `json:"id"`
	NcrID          *int64  `json:"ncr_id,omitempty"`
	Title          string  `json:"title"`
	Description    *string `json:"description,omitempty"`
	Status         string  `json:"status"`
	AssignedUserID *int64  `json:"assigned_user_id,omitempty"`
	DueDate        *string `json:"due_date,omitempty"`
	ClosedAt       *string `json:"closed_at,omitempty"`
}

type capaBody struct {
	NcrID          *int64  `json:"ncr_id"`
	Title          string  `json:"title"`
	Description    *string `json:"description"`
	Status         string  `json:"status"`
	AssignedUserID *int64  `json:"assigned_user_id"`
	DueDate        *string `json:"due_date"`
}

type capaPatchBody struct {
	NcrID          *int64  `json:"ncr_id"`
	Title          *string `json:"title"`
	Description    *string `json:"description"`
	Status         *string `json:"status"`
	AssignedUserID *int64  `json:"assigned_user_id"`
	DueDate        *string `json:"due_date"`
}

// normalizeCapaStatus returns a allowed status or false when invalid.
func normalizeCapaStatus(raw string) (string, bool) {
	st := strings.TrimSpace(raw)
	switch st {
	case "open", "in_review", "closed":
		return st, true
	default:
		return "", false
	}
}

// capaClosedAtSQL returns the closed_at assignment for a status transition.
// closed → now(); reopen away from closed → null; empty status means no change.
func capaClosedAtSQL(status string) (clause string, apply bool) {
	switch status {
	case "closed":
		return "closed_at = now()", true
	case "open", "in_review":
		return "closed_at = null", true
	default:
		return "", false
	}
}

func listCapaRecords(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, _ := auth.FromContext(r.Context())
		rows, err := pool.Query(r.Context(), `
			select id, ncr_id, title, description, status, assigned_user_id, due_date::text, closed_at::text
			from public.qms_capa_records
			where tenant_id = $1
			order by id desc`, tu.TenantID)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Failed to list CAPA records.", "ERR_INTERNAL")
			return
		}
		defer rows.Close()
		var out []CapaRecord
		for rows.Next() {
			var row CapaRecord
			if err := rows.Scan(&row.ID, &row.NcrID, &row.Title, &row.Description, &row.Status, &row.AssignedUserID, &row.DueDate, &row.ClosedAt); err != nil {
				response.Err(w, http.StatusInternalServerError, "Failed to read CAPA records.", "ERR_INTERNAL")
				return
			}
			out = append(out, row)
		}
		if out == nil {
			out = []CapaRecord{}
		}
		response.OK(w, out, "OK")
	}
}

func createCapaRecord(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, _ := auth.FromContext(r.Context())
		var body capaBody
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			response.Validation(w, map[string]string{"body": "Invalid JSON."})
			return
		}
		title := strings.TrimSpace(body.Title)
		if title == "" {
			response.Validation(w, map[string]string{"title": "Title is required."})
			return
		}
		status := strings.TrimSpace(body.Status)
		if status == "" {
			status = "open"
		} else {
			normalized, ok := normalizeCapaStatus(status)
			if !ok {
				response.Validation(w, map[string]string{"status": "Status must be open, in_review, or closed."})
				return
			}
			status = normalized
		}
		var dueDate any
		if body.DueDate != nil && strings.TrimSpace(*body.DueDate) != "" {
			dueDate = strings.TrimSpace(*body.DueDate)
		}
		var id int64
		var err error
		if status == "closed" {
			err = pool.QueryRow(r.Context(), `
				insert into public.qms_capa_records (tenant_id, ncr_id, title, description, status, assigned_user_id, due_date, closed_at, created_by_user_id)
				values ($1, $2, $3, $4, $5, $6, $7::date, now(), $8)
				returning id`,
				tu.TenantID, body.NcrID, title, body.Description, status, body.AssignedUserID, dueDate, tu.AppUserID,
			).Scan(&id)
		} else {
			err = pool.QueryRow(r.Context(), `
				insert into public.qms_capa_records (tenant_id, ncr_id, title, description, status, assigned_user_id, due_date, created_by_user_id)
				values ($1, $2, $3, $4, $5, $6, $7::date, $8)
				returning id`,
				tu.TenantID, body.NcrID, title, body.Description, status, body.AssignedUserID, dueDate, tu.AppUserID,
			).Scan(&id)
		}
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Failed to create CAPA record.", "ERR_INTERNAL")
			return
		}
		row, _ := loadCapa(r.Context(), pool, tu.TenantID, id)
		_ = audit.Log(r.Context(), pool, tu.TenantID, tu.AppUserID, "quality.capa.create", "qms_capa_record", &id, nil, body)
		response.OK(w, row, "Created.")
	}
}

func patchCapaRecord(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, _ := auth.FromContext(r.Context())
		id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
		if err != nil {
			response.Validation(w, map[string]string{"id": "Invalid id."})
			return
		}
		var body capaPatchBody
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			response.Validation(w, map[string]string{"body": "Invalid JSON."})
			return
		}
		before, err := loadCapa(r.Context(), pool, tu.TenantID, id)
		if err != nil {
			response.Err(w, http.StatusNotFound, "CAPA record not found.", "ERR_NOT_FOUND")
			return
		}

		sets := []string{"updated_at = now()"}
		args := []any{id, tu.TenantID}
		n := 3

		if body.Title != nil {
			title := strings.TrimSpace(*body.Title)
			if title == "" {
				response.Validation(w, map[string]string{"title": "Title is required."})
				return
			}
			sets = append(sets, fmt.Sprintf("title = $%d", n))
			args = append(args, title)
			n++
		}
		if body.Description != nil {
			sets = append(sets, fmt.Sprintf("description = $%d", n))
			args = append(args, body.Description)
			n++
		}
		if body.DueDate != nil {
			due := strings.TrimSpace(*body.DueDate)
			if due == "" {
				sets = append(sets, "due_date = null")
			} else {
				sets = append(sets, fmt.Sprintf("due_date = $%d::date", n))
				args = append(args, due)
				n++
			}
		}
		if body.NcrID != nil {
			sets = append(sets, fmt.Sprintf("ncr_id = $%d", n))
			args = append(args, body.NcrID)
			n++
		}
		if body.AssignedUserID != nil {
			sets = append(sets, fmt.Sprintf("assigned_user_id = $%d", n))
			args = append(args, body.AssignedUserID)
			n++
		}
		if body.Status != nil {
			st, ok := normalizeCapaStatus(*body.Status)
			if !ok {
				response.Validation(w, map[string]string{"status": "Status must be open, in_review, or closed."})
				return
			}
			sets = append(sets, fmt.Sprintf("status = $%d", n))
			args = append(args, st)
			n++
			if clause, apply := capaClosedAtSQL(st); apply {
				sets = append(sets, clause)
			}
		}

		if len(sets) == 1 {
			response.OK(w, before, "Updated.")
			return
		}

		q := fmt.Sprintf(`update public.qms_capa_records set %s where id = $1 and tenant_id = $2`, strings.Join(sets, ", "))
		tag, err := pool.Exec(r.Context(), q, args...)
		if err != nil || tag.RowsAffected() == 0 {
			response.Err(w, http.StatusNotFound, "CAPA record not found.", "ERR_NOT_FOUND")
			return
		}
		row, _ := loadCapa(r.Context(), pool, tu.TenantID, id)
		_ = audit.Log(r.Context(), pool, tu.TenantID, tu.AppUserID, "quality.capa.update", "qms_capa_record", &id, before, row)
		response.OK(w, row, "Updated.")
	}
}

func loadCapa(ctx context.Context, pool *pgxpool.Pool, tenantID, id int64) (CapaRecord, error) {
	var row CapaRecord
	err := pool.QueryRow(ctx, `
		select id, ncr_id, title, description, status, assigned_user_id, due_date::text, closed_at::text
		from public.qms_capa_records
		where id = $1 and tenant_id = $2`, id, tenantID).Scan(
		&row.ID, &row.NcrID, &row.Title, &row.Description, &row.Status, &row.AssignedUserID, &row.DueDate, &row.ClosedAt,
	)
	return row, err
}
