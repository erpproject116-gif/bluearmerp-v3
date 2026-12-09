package demoonboard

import (
	"net/http"
	"strings"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

func (s *service) postPoolRefill(w http.ResponseWriter, r *http.Request) {
	secret := strings.TrimSpace(s.cfg.DemoJobSecret)
	if secret == "" {
		response.Err(w, http.StatusServiceUnavailable, "Demo job secret not configured.", "ERR_UNAVAILABLE")
		return
	}
	if strings.TrimSpace(r.Header.Get("X-Demo-Job-Secret")) != secret {
		response.Err(w, http.StatusUnauthorized, "Invalid job secret.", "ERR_UNAUTHORIZED")
		return
	}

	result, err := s.refillGuestPool(r.Context())
	if err != nil {
		response.Err(w, http.StatusInternalServerError, err.Error(), "ERR_INTERNAL")
		return
	}
	response.OK(w, result, "Guest pool refill complete.")
}