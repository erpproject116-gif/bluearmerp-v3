package crm

import (
	"context"
	"encoding/json"
	"net/http"
	"regexp"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/audit"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

var stageKeyRe = regexp.MustCompile(`^[a-z][a-z0-9_]{0,49}$`)

type PipelineStage struct {
	ID         int64  `json:"id"`
	EntityKind string `json:"entity_kind"`
	StageKey   string `json:"stage_key"`
	Label      string `json:"label"`
	SortOrder  int    `json:"sort_order"`
	IsSystem   bool   `json:"is_system"`
	IsActive   bool   `json:"is_active"`
	IsWon      bool   `json:"is_won"`
	IsLost     bool   `json:"is_lost"`
}

type pipelineStageBody struct {
	EntityKind string `json:"entity_kind"`
	StageKey   string `json:"stage_key"`
	Label      string `json:"label"`
	SortOrder  *int   `json:"sort_order"`
	IsActive   *bool  `json:"is_active"`
	IsWon      *bool  `json:"is_won"`
	IsLost     *bool  `json:"is_lost"`
}

func registerPipelineStageRoutes(r chi.Router, pool *pgxpool.Pool) {
	r.Get("/pipeline-stages", listPipelineStages(pool))
	r.With(auth.RequireManageCrmRules).Post("/pipeline-stages", createPipelineStage(pool))
	r.With(auth.RequireManageCrmRules).Patch("/pipeline-stages/{id}", patchPipelineStage(pool))
}

func listPipelineStages(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, _ := auth.FromContext(r.Context())
		kind := strings.TrimSpace(r.URL.Query().Get("entity_kind"))
		includeInactive := strings.TrimSpace(r.URL.Query().Get("include_inactive")) == "1"
		args := []any{tu.TenantID}
		where := "tenant_id = $1"
		n := 2
		if kind == "lead" || kind == "opportunity" {
			where += " and entity_kind = $" + strconv.Itoa(n)
			args = append(args, kind)
			n++
		}
		if !includeInactive {
			where += " and is_active = true"
		}
		rows, err := pool.Query(r.Context(), `
			select id, entity_kind, stage_key, label, sort_order, is_system, is_active, is_won, is_lost
			from public.crm_pipeline_stages
			where `+where+`
			order by entity_kind, sort_order, id`, args...)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Failed to list pipeline stages.", "ERR_INTERNAL")
			return
		}
		defer rows.Close()
		var out []PipelineStage
		for rows.Next() {
			var row PipelineStage
			if err := rows.Scan(
				&row.ID, &row.EntityKind, &row.StageKey, &row.Label, &row.SortOrder,
				&row.IsSystem, &row.IsActive, &row.IsWon, &row.IsLost,
			); err != nil {
				response.Err(w, http.StatusInternalServerError, "Failed to read pipeline stages.", "ERR_INTERNAL")
				return
			}
			out = append(out, row)
		}
		if out == nil {
			out = []PipelineStage{}
		}
		response.OK(w, out, "OK")
	}
}

func createPipelineStage(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, _ := auth.FromContext(r.Context())
		var body pipelineStageBody
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			response.Validation(w, map[string]string{"body": "Invalid JSON."})
			return
		}
		kind := strings.TrimSpace(body.EntityKind)
		if kind != "lead" && kind != "opportunity" {
			response.Validation(w, map[string]string{"entity_kind": "Choose lead or opportunity."})
			return
		}
		key := strings.TrimSpace(strings.ToLower(body.StageKey))
		if !stageKeyRe.MatchString(key) {
			response.Validation(w, map[string]string{"stage_key": "Use a short lowercase key like follow_up."})
			return
		}
		label := strings.TrimSpace(body.Label)
		if label == "" {
			response.Validation(w, map[string]string{"label": "Label is required."})
			return
		}
		sortOrder := 100
		if body.SortOrder != nil {
			sortOrder = *body.SortOrder
		}
		isWon := body.IsWon != nil && *body.IsWon
		isLost := body.IsLost != nil && *body.IsLost
		if isWon && isLost {
			response.Validation(w, map[string]string{"is_won": "A stage cannot be both won and lost."})
			return
		}
		var id int64
		err := pool.QueryRow(r.Context(), `
			insert into public.crm_pipeline_stages (
			  tenant_id, entity_kind, stage_key, label, sort_order, is_system, is_active, is_won, is_lost
			) values ($1,$2,$3,$4,$5,false,true,$6,$7)
			returning id`,
			tu.TenantID, kind, key, label, sortOrder, isWon, isLost,
		).Scan(&id)
		if err != nil {
			if strings.Contains(err.Error(), "crm_pipeline_stages") && strings.Contains(err.Error(), "unique") {
				response.Validation(w, map[string]string{"stage_key": "That stage key already exists."})
				return
			}
			response.Err(w, http.StatusInternalServerError, "Failed to create stage.", "ERR_INTERNAL")
			return
		}
		_ = audit.Log(r.Context(), pool, tu.TenantID, tu.AppUserID, "crm.pipeline_stage.create", "crm_pipeline_stage", &id, nil, body)
		row, err := loadPipelineStage(r.Context(), pool, tu.TenantID, id)
		if err != nil {
			response.OK(w, PipelineStage{ID: id, EntityKind: kind, StageKey: key, Label: label, SortOrder: sortOrder, IsActive: true, IsWon: isWon, IsLost: isLost}, "Created.")
			return
		}
		response.OK(w, row, "Created.")
	}
}

func patchPipelineStage(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, _ := auth.FromContext(r.Context())
		id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
		if err != nil {
			response.Validation(w, map[string]string{"id": "Invalid id."})
			return
		}
		existing, err := loadPipelineStage(r.Context(), pool, tu.TenantID, id)
		if err != nil {
			response.Err(w, http.StatusNotFound, "Stage not found.", "ERR_NOT_FOUND")
			return
		}
		var body pipelineStageBody
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			response.Validation(w, map[string]string{"body": "Invalid JSON."})
			return
		}
		label := existing.Label
		if body.Label != "" {
			label = strings.TrimSpace(body.Label)
			if label == "" {
				response.Validation(w, map[string]string{"label": "Label is required."})
				return
			}
		}
		sortOrder := existing.SortOrder
		if body.SortOrder != nil {
			sortOrder = *body.SortOrder
		}
		isActive := existing.IsActive
		if body.IsActive != nil {
			if existing.IsSystem && !*body.IsActive {
				response.Validation(w, map[string]string{"is_active": "System stages cannot be turned off."})
				return
			}
			isActive = *body.IsActive
		}
		isWon := existing.IsWon
		isLost := existing.IsLost
		if !existing.IsSystem {
			if body.IsWon != nil {
				isWon = *body.IsWon
			}
			if body.IsLost != nil {
				isLost = *body.IsLost
			}
		}
		if isWon && isLost {
			response.Validation(w, map[string]string{"is_won": "A stage cannot be both won and lost."})
			return
		}
		tag, err := pool.Exec(r.Context(), `
			update public.crm_pipeline_stages set
			  label=$3, sort_order=$4, is_active=$5, is_won=$6, is_lost=$7, updated_at=now()
			where id=$1 and tenant_id=$2`,
			id, tu.TenantID, label, sortOrder, isActive, isWon, isLost,
		)
		if err != nil || tag.RowsAffected() == 0 {
			response.Err(w, http.StatusNotFound, "Stage not found.", "ERR_NOT_FOUND")
			return
		}
		_ = audit.Log(r.Context(), pool, tu.TenantID, tu.AppUserID, "crm.pipeline_stage.update", "crm_pipeline_stage", &id, nil, body)
		row, err := loadPipelineStage(r.Context(), pool, tu.TenantID, id)
		if err != nil {
			response.Err(w, http.StatusInternalServerError, "Failed to reload stage.", "ERR_INTERNAL")
			return
		}
		response.OK(w, row, "Updated.")
	}
}

func loadPipelineStage(ctx context.Context, pool *pgxpool.Pool, tenantID, id int64) (PipelineStage, error) {
	var row PipelineStage
	err := pool.QueryRow(ctx, `
		select id, entity_kind, stage_key, label, sort_order, is_system, is_active, is_won, is_lost
		from public.crm_pipeline_stages
		where id=$1 and tenant_id=$2`, id, tenantID).Scan(
		&row.ID, &row.EntityKind, &row.StageKey, &row.Label, &row.SortOrder,
		&row.IsSystem, &row.IsActive, &row.IsWon, &row.IsLost,
	)
	return row, err
}

func assertActiveStage(ctx context.Context, pool *pgxpool.Pool, tenantID int64, entityKind, key string) error {
	key = strings.TrimSpace(key)
	var ok bool
	err := pool.QueryRow(ctx, `
		select exists(
		  select 1 from public.crm_pipeline_stages
		  where tenant_id=$1 and entity_kind=$2 and stage_key=$3 and is_active=true
		)`, tenantID, entityKind, key).Scan(&ok)
	if err != nil {
		return err
	}
	if !ok {
		return pgx.ErrNoRows
	}
	return nil
}

func defaultStageKey(ctx context.Context, pool *pgxpool.Pool, tenantID int64, entityKind, preferred string) (string, error) {
	preferred = strings.TrimSpace(preferred)
	if preferred != "" {
		if err := assertActiveStage(ctx, pool, tenantID, entityKind, preferred); err == nil {
			return preferred, nil
		}
	}
	var key string
	err := pool.QueryRow(ctx, `
		select stage_key from public.crm_pipeline_stages
		where tenant_id=$1 and entity_kind=$2 and is_active=true and is_lost=false
		order by sort_order, id
		limit 1`, tenantID, entityKind).Scan(&key)
	if err != nil {
		return "", err
	}
	return key, nil
}
