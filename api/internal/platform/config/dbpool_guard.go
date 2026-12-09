package config

import (
	"context"
	"fmt"
	"sync"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/samplescope"
)

type connSampleState struct {
	mu    sync.Mutex
	view  string
	batch string
}

var connStates sync.Map // *pgx.Conn -> *connSampleState

func connState(c *pgx.Conn) *connSampleState {
	if v, ok := connStates.Load(c); ok {
		return v.(*connSampleState)
	}
	st := &connSampleState{}
	actual, _ := connStates.LoadOrStore(c, st)
	return actual.(*connSampleState)
}

func applyConnSampleSettings(ctx context.Context, conn *pgx.Conn, view, batch string) error {
	_, err := conn.Exec(ctx, `
		select set_config('app.sample_view', $1, false),
		       set_config('app.sample_write_batch', $2, false)`, view, batch)
	return err
}

func resetConnSampleSettings(ctx context.Context, conn *pgx.Conn) error {
	return applyConnSampleSettings(ctx, conn, "", "")
}

func desiredSettings(ctx context.Context) (view, batch string) {
	m := samplescope.FromContext(ctx)
	view = samplescope.ModeString(m)
	if samplescope.WriteBatchFromContext(ctx) > 0 && (m == samplescope.ModeSample || m == samplescope.ModeEngine) {
		batch = fmt.Sprintf("%d", samplescope.WriteBatchFromContext(ctx))
	}
	return view, batch
}

func configureGuardedPool(poolCfg *pgxpool.Config) {
	poolCfg.AfterConnect = func(ctx context.Context, conn *pgx.Conn) error {
		_, err := conn.Exec(ctx, `set role bluearm_app`)
		return err
	}
	poolCfg.BeforeAcquire = func(ctx context.Context, conn *pgx.Conn) bool {
		view, batch := desiredSettings(ctx)
		st := connState(conn)
		st.mu.Lock()
		defer st.mu.Unlock()
		if st.view == view && st.batch == batch {
			return true
		}
		if err := applyConnSampleSettings(ctx, conn, view, batch); err != nil {
			return false
		}
		st.view = view
		st.batch = batch
		return true
	}
	poolCfg.AfterRelease = func(conn *pgx.Conn) bool {
		ctx := context.Background()
		st := connState(conn)
		st.mu.Lock()
		defer st.mu.Unlock()
		if st.view == "" && st.batch == "" {
			return true
		}
		if err := resetConnSampleSettings(ctx, conn); err != nil {
			return false
		}
		st.view = ""
		st.batch = ""
		return true
	}
}