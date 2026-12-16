package reports

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

func RegisterRoutes(r chi.Router, pool *pgxpool.Pool) {
	r.Get("/reports/catalog", func(w http.ResponseWriter, _ *http.Request) {
		response.OK(w, Catalog(), "OK")
	})
	RegisterScheduleRoutes(r, pool)
}
