package samplescope

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

// MeBlock builds the auth/me `sample` JSON object.
func MeBlock(ctx context.Context, pool *pgxpool.Pool, tenantID int64, guardEnabled, sampleViewWritable, isDemo bool) map[string]any {
	batchID, _ := ActiveBatchID(ctx, pool, tenantID)
	mode := FromContext(ctx)
	if !guardEnabled && !isDemo {
		mode = ModeReal
	}
	writable := sampleViewWritable || isDemo
	out := map[string]any{
		"loaded":   batchID > 0,
		"mode":     string(mode),
		"writable": writable,
	}
	if batchID > 0 {
		out["batch_id"] = batchID
		var rowCount int64
		_ = pool.QueryRow(ctx, `select count(*) from public.sample_batch_rows where batch_id = $1`, batchID).Scan(&rowCount)
		out["counts"] = map[string]any{"rows": rowCount}
	}
	return out
}