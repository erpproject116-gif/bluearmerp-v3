package middleware

import (
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/tenantguard"
)

const guestUploadMaxBytes = 2 << 20 // 2 MiB

// GuestRestrictions blocks high-abuse surfaces for one-click guest practice tenants.
func GuestRestrictions(pool *pgxpool.Pool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			ctx := r.Context()
			tu, ok := auth.FromContext(ctx)
			if !ok || tu.TenantID <= 0 {
				next.ServeHTTP(w, r)
				return
			}
			if !tenantguard.IsGuestDemo(ctx, pool, tu.TenantID) {
				next.ServeHTTP(w, r)
				return
			}

			p := strings.ToLower(r.URL.Path)
			if blockedGuestPath(r.Method, p) {
				response.Err(w, http.StatusForbidden,
					"This action is not available in a practice store. Start a free trial for your own workspace.",
					"ERR_GUEST_FORBIDDEN")
				return
			}
			if r.ContentLength > guestUploadMaxBytes {
				response.Err(w, http.StatusRequestEntityTooLarge,
					"Uploads over 2 MB are not available in a practice store.",
					"ERR_GUEST_UPLOAD_LIMIT")
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

func blockedGuestPath(method, path string) bool {
	if method == http.MethodGet || method == http.MethodHead || method == http.MethodOptions {
		if strings.Contains(path, "/billing") {
			return true
		}
		return false
	}
	blocks := []string{
		"/api/v1/user-management/invites",
		"/api/v1/platform/integrations/outbound-webhook",
		"/api/v1/billing",
		"/api/v1/platform/trial/provision",
	}
	for _, b := range blocks {
		if path == b || strings.HasPrefix(path, b+"/") {
			return true
		}
	}
	if strings.HasSuffix(path, "/export") {
		return true
	}
	return false
}