package demoonboard

import "errors"

var errCodeExhausted = errors.New("could not allocate a unique demo company code")

var (
	errTurnstileNotConfigured = errors.New("turnstile not configured")
	errTurnstileMissing       = errors.New("turnstile token missing")
	errTurnstileFailed        = errors.New("turnstile verification failed")
	errGuestPoolEmpty         = errors.New("guest pool empty")
)
