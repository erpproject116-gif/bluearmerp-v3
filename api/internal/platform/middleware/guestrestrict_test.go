package middleware

import (
	"net/http"
	"testing"
)

func TestBlockedGuestPath(t *testing.T) {
	if !blockedGuestPath(http.MethodPost, "/api/v1/user-management/invites") {
		t.Fatal("invites should block")
	}
	if !blockedGuestPath(http.MethodPut, "/api/v1/platform/integrations/outbound-webhook/1") {
		t.Fatal("webhooks should block")
	}
	if blockedGuestPath(http.MethodGet, "/api/v1/inventory/partners") {
		t.Fatal("ordinary GET should not block")
	}
}