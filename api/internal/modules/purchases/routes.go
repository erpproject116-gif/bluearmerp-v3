package purchases

import (
	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

// RegisterRoutes mounts Purchases helpers under /purchases (Phase 1: bill-import).
func RegisterRoutes(r chi.Router, pool *pgxpool.Pool) {
	r.Route("/purchases", func(pr chi.Router) {
		registerBillImportRoutes(pr, pool)
	})
}

func registerBillImportRoutes(r chi.Router, pool *pgxpool.Pool) {
	requireWrite := auth.RequirePermission("purchases.purchases_new", auth.AccessWrite)
	r.With(requireWrite).Post("/bill-import/parse", parseBillImport(pool))
	r.With(requireWrite).Post("/bill-import/match-items", matchBillImportItems(pool))
}
