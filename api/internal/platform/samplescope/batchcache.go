package samplescope

import (
	"context"
	"sync"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type batchEntry struct {
	batchID int64
	until   time.Time
}

var (
	batchMu sync.Mutex
	batches = map[int64]batchEntry{}
)

const batchTTL = 5 * time.Second

// ActiveBatchID returns the loaded sample batch id for a tenant, or 0.
func ActiveBatchID(ctx context.Context, pool *pgxpool.Pool, tenantID int64) (int64, error) {
	if tenantID <= 0 {
		return 0, nil
	}
	now := time.Now()
	batchMu.Lock()
	if e, ok := batches[tenantID]; ok && now.Before(e.until) {
		id := e.batchID
		batchMu.Unlock()
		return id, nil
	}
	batchMu.Unlock()

	var id int64
	err := pool.QueryRow(ctx, `
		select coalesce(id, 0) from public.sample_batches
		where tenant_id = $1 and status = 'loaded'
		order by id desc limit 1`, tenantID).Scan(&id)
	if err != nil {
		return 0, err
	}

	batchMu.Lock()
	batches[tenantID] = batchEntry{batchID: id, until: now.Add(batchTTL)}
	batchMu.Unlock()
	return id, nil
}

// InvalidateBatchCache clears cached batch lookups for a tenant (after load/remove).
func InvalidateBatchCache(tenantID int64) {
	if tenantID <= 0 {
		return
	}
	batchMu.Lock()
	delete(batches, tenantID)
	batchMu.Unlock()
}