package demoonboard

import (
	"fmt"
	"sync"
	"testing"
)

func TestGuestClaimRateLimitIP(t *testing.T) {
	guestRLInit = sync.Once{}
	ipLim, globalLim := guestRateLimiters()
	_ = globalLim
	for i := 0; i < 3; i++ {
		if !guestClaimAllowed("1.2.3.4", 1000) {
			t.Fatalf("claim %d should pass", i+1)
		}
	}
	if guestClaimAllowed("1.2.3.4", 1000) {
		t.Fatal("4th claim from same IP should fail")
	}
	_ = ipLim
}

func TestGuestClaimGlobalCap(t *testing.T) {
	// Fresh process: burn two distinct IPs against a cap of 2.
	guestRLInit = sync.Once{}
	guestIPLimiter = nil
	guestGlobalLimiter = nil
	for i := 0; i < 2; i++ {
		if !guestClaimAllowed(fmt.Sprintf("10.0.0.%d", i), 2) {
			t.Fatalf("claim %d should pass", i+1)
		}
	}
	if guestClaimAllowed("10.0.0.50", 2) {
		t.Fatal("global cap should block")
	}
}