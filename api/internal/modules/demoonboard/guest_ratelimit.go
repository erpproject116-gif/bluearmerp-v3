package demoonboard

import (
	"fmt"
	"sync"
	"time"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/ratelimit"
)

var (
	guestIPLimiter    *ratelimit.FixedWindow
	guestGlobalLimiter *ratelimit.FixedWindow
	guestRLInit       sync.Once
)

func guestRateLimiters() (*ratelimit.FixedWindow, *ratelimit.FixedWindow) {
	guestRLInit.Do(func() {
		guestIPLimiter = ratelimit.NewFixedWindow(time.Hour)
		guestGlobalLimiter = ratelimit.NewFixedWindow(time.Hour)
	})
	return guestIPLimiter, guestGlobalLimiter
}

func guestClaimAllowed(ip string, globalCap int) bool {
	ipLim, globalLim := guestRateLimiters()
	if !ipLim.Allow("ip:"+ip, 3) {
		return false
	}
	if globalCap > 0 && !globalLim.Allow("global", globalCap) {
		return false
	}
	return true
}

func guestRateLimitKey(ip string) string {
	return fmt.Sprintf("guest:%s", ip)
}