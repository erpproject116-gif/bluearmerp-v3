package middleware

import (
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/samplescope"
)

// SampleView resolves X-Sample-View after authentication.
func SampleView(pool *pgxpool.Pool, sampleViewWritable bool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			ctx := r.Context()
			tu, ok := auth.FromContext(ctx)
			if !ok || tu.TenantID <= 0 {
				next.ServeHTTP(w, r.WithContext(samplescope.WithMode(ctx, samplescope.ModeReal)))
				return
			}

			var isDemo bool
			_ = pool.QueryRow(ctx, `select coalesce(is_demo, false) from public.tenants where id = $1`, tu.TenantID).Scan(&isDemo)

			batchID, err := samplescope.ActiveBatchID(ctx, pool, tu.TenantID)
			if err != nil {
				next.ServeHTTP(w, r.WithContext(samplescope.WithMode(ctx, samplescope.ModeReal)))
				return
			}
			info := samplescope.TenantSampleInfo{
				TenantID:    tu.TenantID,
				IsDemo:      isDemo,
				BatchLoaded: batchID > 0,
			}
			mode := samplescope.ParseClientMode(r.Header.Get(samplescope.ClientHeaderName()), info)
			ctx = samplescope.WithMode(ctx, mode)
			if mode == samplescope.ModeSample && (sampleViewWritable || isDemo) && batchID > 0 {
				ctx = samplescope.WithWriteBatch(ctx, batchID)
			}
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}