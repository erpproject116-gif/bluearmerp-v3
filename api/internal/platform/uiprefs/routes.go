package uiprefs

import (
	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// RegisterRoutes mounts self-only UI preferences on the protected router.
// Paths have no user id. The handler reads auth.FromContext only.
func RegisterRoutes(r chi.Router, pool *pgxpool.Pool) {
	register(r, pgStore{pool: pool})
}

func register(r chi.Router, store Store) {
	r.Get("/users/me/ui-preferences", getUIPreferences(store))
	r.Patch("/users/me/ui-preferences", patchUIPreferences(store))
}
