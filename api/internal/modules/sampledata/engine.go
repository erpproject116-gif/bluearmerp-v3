package sampledata

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/audit"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/codes"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/aggcache"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/config"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/samplescope"
)

type Service struct {
	Pool *pgxpool.Pool
	Cfg  config.Config
}

type BatchStatus struct {
	ID             int64          `json:"id"`
	Status         string         `json:"status"`
	DatasetCode    string         `json:"dataset_code"`
	DatasetVersion int            `json:"dataset_version"`
	Tier           string         `json:"tier"`
	AnchorDate     string         `json:"anchor_date"`
	Progress       map[string]any `json:"progress"`
	Error          string         `json:"error,omitempty"`
	IdempotencyKey string         `json:"idempotency_key,omitempty"`
	RowCount       int64          `json:"row_count,omitempty"`
	Checks         []VerifyCheck  `json:"checks,omitempty"`
}

func (s *Service) Enabled() bool {
	return s.Cfg.SampleDataEngineEnabled
}

func (s *Service) Load(ctx context.Context, actor auth.TenantUser, idempotencyKey, tier string) (int64, error) {
	if !s.Enabled() {
		return 0, errEngineDisabled
	}
	idempotencyKey = strings.TrimSpace(idempotencyKey)
	if idempotencyKey == "" {
		return 0, errIdempotencyKey
	}
	if err := assertActor(actor); err != nil {
		return 0, err
	}
	tier = strings.ToLower(strings.TrimSpace(tier))
	if tier != "lite" && tier != "standard" {
		return 0, errInvalidTier
	}

	batchID, alreadyLoaded, err := s.reserveBatch(ctx, actor, idempotencyKey, tier)
	if err != nil {
		return batchID, err
	}
	if alreadyLoaded {
		return batchID, nil
	}
	return s.finishLoad(ctx, actor, batchID, tier)
}

func (s *Service) finishLoad(ctx context.Context, actor auth.TenantUser, batchID int64, tier string) (int64, error) {
	_ = audit.LogSync(ctx, s.Pool, actor.TenantID, actor.AppUserID, "sample_data.load.started", "sample_batch", &batchID, nil, map[string]any{
		"tier": tier, "dataset_code": datasetCode,
	})

	loadCtx := s.engineContext(ctx, batchID)
	if err := runMasterLoadSteps(loadCtx, s.Pool, actor.TenantID, batchID, tier); err != nil {
		_, _ = s.Pool.Exec(ctx, `
			update public.sample_batches set status = 'failed', error = $2, finished_at = now() where id = $1`,
			batchID, err.Error())
		return batchID, err
	}
	// Standard currently reuses the lite document generator at 13 weeks until
	// gen_standard POS/transfers keep stock in balance for a full 12-month span.
	weeks := 13
	if tier == "standard" {
		weeks = 13
	}
	if tier == "lite" || tier == "standard" {
		if err := runLiteDocumentSteps(loadCtx, s.Pool, actor.TenantID, actor.AppUserID, batchID, weeks); err != nil {
			_, _ = s.Pool.Exec(ctx, `
				update public.sample_batches set status = 'failed', error = $2, finished_at = now() where id = $1`,
				batchID, err.Error())
			return batchID, err
		}
	}
	if tier == "standard" {
		if err := runStandardDocumentSteps(loadCtx, s.Pool, actor.TenantID, actor.AppUserID, batchID); err != nil {
			_, _ = s.Pool.Exec(ctx, `
				update public.sample_batches set status = 'failed', error = $2, finished_at = now() where id = $1`,
				batchID, err.Error())
			return batchID, err
		}
	}

	var rowCount int64
	_ = s.Pool.QueryRow(ctx, `select count(*) from public.sample_batch_rows where batch_id = $1`, batchID).Scan(&rowCount)
	_, _ = s.Pool.Exec(ctx, `
		update public.sample_batches
		set status = 'loaded', finished_at = now(),
		    progress = coalesce(progress, '{}'::jsonb) || jsonb_build_object('row_count', $2::bigint)
		where id = $1`, batchID, rowCount)

	_ = audit.LogSync(ctx, s.Pool, actor.TenantID, actor.AppUserID, "sample_data.load.finished", "sample_batch", &batchID, nil, map[string]any{
		"tier": tier, "row_count": rowCount,
	})
	samplescope.InvalidateBatchCache(actor.TenantID)
	aggcache.InvalidateTenant(actor.TenantID)
	return batchID, nil
}

func (s *Service) engineContext(ctx context.Context, batchID int64) context.Context {
	if !s.Cfg.SampleGuardEnabled {
		return ctx
	}
	ctx = samplescope.WithMode(ctx, samplescope.ModeEngine)
	return samplescope.WithWriteBatch(ctx, batchID)
}

func (s *Service) reserveBatch(ctx context.Context, actor auth.TenantUser, idempotencyKey, tier string) (batchID int64, alreadyLoaded bool, err error) {
	tx, err := s.Pool.Begin(ctx)
	if err != nil {
		return 0, false, err
	}
	defer tx.Rollback(ctx)
	if err := assertSafeTenant(ctx, tx, actor.TenantID, s.Cfg.DemoLeadgenTenantCode, s.Cfg.CmsPublicTenantCode); err != nil {
		return 0, false, err
	}
	if _, err := tx.Exec(ctx, `select pg_advisory_xact_lock(hashtext($1))`, fmt.Sprintf("sampledata:%d", actor.TenantID)); err != nil {
		return 0, false, err
	}

	var existingID int64
	var existingKey string
	var existingStatus string
	err = tx.QueryRow(ctx, `
		select id, idempotency_key, status from public.sample_batches
		where tenant_id = $1 and status in ('loading','loaded','removing')`, actor.TenantID).Scan(&existingID, &existingKey, &existingStatus)
	if err == nil {
		if existingKey == idempotencyKey {
			if err := tx.Commit(ctx); err != nil {
				return 0, false, err
			}
			return existingID, existingStatus == "loaded", nil
		}
		return 0, false, errActiveBatch
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return 0, false, err
	}

	var failedID int64
	err = tx.QueryRow(ctx, `
		select id from public.sample_batches
		where tenant_id = $1 and status = 'failed'
		order by id desc limit 1`, actor.TenantID).Scan(&failedID)
	if err == nil {
		if err := tx.Commit(ctx); err != nil {
			return 0, false, err
		}
		if err := s.removeBatch(ctx, actor, failedID); err != nil {
			return 0, false, err
		}
		return s.createLoadingBatch(ctx, actor, idempotencyKey, tier)
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return 0, false, err
	}

	anchor := anchorDateManila()
	err = tx.QueryRow(ctx, `
		insert into public.sample_batches (
		  tenant_id, dataset_code, dataset_version, tier, anchor_date, status,
		  idempotency_key, requested_by_user_id
		) values ($1,$2,$3,$4,$5,'loading',$6,$7)
		returning id`,
		actor.TenantID, datasetCode, datasetVersion, tier, anchor.Format("2006-01-02"),
		idempotencyKey, actor.AppUserID).Scan(&batchID)
	if err != nil {
		return 0, false, err
	}
	if err := tx.Commit(ctx); err != nil {
		return 0, false, err
	}
	return batchID, false, nil
}

func (s *Service) createLoadingBatch(ctx context.Context, actor auth.TenantUser, idempotencyKey, tier string) (int64, bool, error) {
	tx, err := s.Pool.Begin(ctx)
	if err != nil {
		return 0, false, err
	}
	defer tx.Rollback(ctx)
	if _, err := tx.Exec(ctx, `select pg_advisory_xact_lock(hashtext($1))`, fmt.Sprintf("sampledata:%d", actor.TenantID)); err != nil {
		return 0, false, err
	}
	anchor := anchorDateManila()
	var newBatchID int64
	err = tx.QueryRow(ctx, `
		insert into public.sample_batches (
		  tenant_id, dataset_code, dataset_version, tier, anchor_date, status,
		  idempotency_key, requested_by_user_id
		) values ($1,$2,$3,$4,$5,'loading',$6,$7)
		returning id`,
		actor.TenantID, datasetCode, datasetVersion, tier, anchor.Format("2006-01-02"),
		idempotencyKey, actor.AppUserID).Scan(&newBatchID)
	if err != nil {
		return 0, false, err
	}
	if err := tx.Commit(ctx); err != nil {
		return 0, false, err
	}
	return newBatchID, false, nil
}

func (s *Service) Remove(ctx context.Context, actor auth.TenantUser) error {
	if !s.Enabled() {
		return errEngineDisabled
	}
	if err := assertActor(actor); err != nil {
		return err
	}
	tx, err := s.Pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if err := assertSafeTenant(ctx, tx, actor.TenantID, s.Cfg.DemoLeadgenTenantCode, s.Cfg.CmsPublicTenantCode); err != nil {
		return err
	}
	var batchID int64
	err = tx.QueryRow(ctx, `
		select id from public.sample_batches
		where tenant_id = $1 and status in ('loaded','failed','loading')
		order by case status when 'loaded' then 0 when 'loading' then 1 else 2 end, id desc
		limit 1`, actor.TenantID).Scan(&batchID)
	if errors.Is(err, pgx.ErrNoRows) {
		return errNoBatch
	}
	if err != nil {
		return err
	}
	_ = tx.Rollback(ctx)
	return s.removeBatch(ctx, actor, batchID)
}

func (s *Service) removeBatch(ctx context.Context, actor auth.TenantUser, batchID int64) error {
	tx, err := s.Pool.Begin(ctx)
	if err != nil {
		return err
	}
	var tenantID int64
	var status string
	if err := tx.QueryRow(ctx, `select tenant_id, status from public.sample_batches where id = $1`, batchID).Scan(&tenantID, &status); err != nil {
		_ = tx.Rollback(ctx)
		return err
	}
	if status == "removed" {
		_ = tx.Rollback(ctx)
		return nil
	}
	if _, err := tx.Exec(ctx, `select pg_advisory_xact_lock(hashtext($1))`, fmt.Sprintf("sampledata:%d", tenantID)); err != nil {
		_ = tx.Rollback(ctx)
		return err
	}
	_, _ = tx.Exec(ctx, `update public.sample_batches set status = 'removing' where id = $1`, batchID)
	if err := assertNoRealReferences(ctx, tx, batchID); err != nil {
		_ = tx.Rollback(ctx)
		return err
	}
	if err := tx.Commit(ctx); err != nil {
		return err
	}

	_ = audit.LogSync(ctx, s.Pool, tenantID, actor.AppUserID, "sample_data.remove.started", "sample_batch", &batchID, nil, nil)

	ctx = s.engineContext(ctx, batchID)

	const chunk = 500
	for {
		tx, err := s.Pool.Begin(ctx)
		if err != nil {
			return err
		}
		rows, err := tx.Query(ctx, `
			select table_name, row_id from public.sample_batch_rows
			where batch_id = $1
			order by seq desc
			limit $2`, batchID, chunk)
		if err != nil {
			_ = tx.Rollback(ctx)
			return err
		}
		type pair struct{ table, id string }
		var pairs []pair
		for rows.Next() {
			var p pair
			if err := rows.Scan(&p.table, &p.id); err != nil {
				rows.Close()
				_ = tx.Rollback(ctx)
				return err
			}
			pairs = append(pairs, p)
		}
		rows.Close()
		if err := rows.Err(); err != nil {
			_ = tx.Rollback(ctx)
			return err
		}
		if len(pairs) == 0 {
			_ = tx.Rollback(ctx)
			break
		}
		for _, p := range pairs {
			tbl, ok := safeTaggedTable(p.table)
			if !ok {
				_ = tx.Rollback(ctx)
				return fmt.Errorf("unknown sample table %s", p.table)
			}
			if _, err := tx.Exec(ctx, fmt.Sprintf(`delete from public.%s where id = $1`, tbl), p.id); err != nil {
				_ = tx.Rollback(ctx)
				return err
			}
			_, _ = tx.Exec(ctx, `
				delete from public.sample_batch_rows where batch_id = $1 and table_name = $2 and row_id = $3`,
				batchID, p.table, p.id)
		}
		if err := codes.DeleteSampleSeries(ctx, tx, tenantID); err != nil {
			_ = tx.Rollback(ctx)
			return err
		}
		if err := tx.Commit(ctx); err != nil {
			return err
		}
	}

	_, _ = s.Pool.Exec(ctx, `delete from public.sample_batch_rows where batch_id = $1`, batchID)
	_, _ = s.Pool.Exec(ctx, `delete from public.sample_batch_files where batch_id = $1`, batchID)
	_, _ = s.Pool.Exec(ctx, `
		update public.sample_batches set status = 'removed', removed_at = now(), finished_at = coalesce(finished_at, now())
		where id = $1`, batchID)

	var remaining int64
	_ = s.Pool.QueryRow(ctx, `select count(*) from public.sample_batch_rows where batch_id = $1`, batchID).Scan(&remaining)
	_ = audit.LogSync(ctx, s.Pool, tenantID, actor.AppUserID, "sample_data.remove.finished", "sample_batch", &batchID, nil, map[string]any{
		"row_count_remaining": remaining,
	})
	samplescope.InvalidateBatchCache(tenantID)
	aggcache.InvalidateTenant(tenantID)
	return nil
}

func safeTaggedTable(name string) (string, bool) {
	for _, t := range TaggedTables {
		if t == name {
			return t, true
		}
	}
	return "", false
}

func (s *Service) Status(ctx context.Context, actor auth.TenantUser) (*BatchStatus, error) {
	if !s.Enabled() {
		return nil, errEngineDisabled
	}
	if err := assertActorRead(actor); err != nil {
		return nil, err
	}
	var b BatchStatus
	var progress []byte
	var anchor time.Time
	err := s.Pool.QueryRow(ctx, `
		select id, status, dataset_code, dataset_version, tier, anchor_date, progress, coalesce(error,''),
		       coalesce(idempotency_key,'')
		from public.sample_batches
		where tenant_id = $1 and status in ('loading','loaded','removing','failed')
		order by id desc limit 1`, actor.TenantID).Scan(
		&b.ID, &b.Status, &b.DatasetCode, &b.DatasetVersion, &b.Tier, &anchor, &progress, &b.Error, &b.IdempotencyKey)
	if errors.Is(err, pgx.ErrNoRows) {
		return &BatchStatus{Status: "none"}, nil
	}
	if err != nil {
		return nil, err
	}
	b.AnchorDate = anchor.Format("2006-01-02")
	_ = json.Unmarshal(progress, &b.Progress)
	_ = s.Pool.QueryRow(ctx, `select count(*) from public.sample_batch_rows where batch_id = $1`, b.ID).Scan(&b.RowCount)
	if b.Status == "loaded" && strings.EqualFold(b.Tier, "standard") {
		checks, _ := RunVerifyChecks(ctx, s.Pool, actor.TenantID, b.ID)
		b.Checks = checks
	}
	return &b, nil
}